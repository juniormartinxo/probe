import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { isModel, type Cli } from "./generation-request.ts";
import { providers } from "./providers/index.ts";
import {
  exitMessage,
  type CliExit,
  type FailureReason,
  type GenerationOutcome,
  type ModelListing,
  type Provider,
} from "./providers/provider.ts";

export interface CliCall {
  cli: Cli;
  env: NodeJS.ProcessEnv;
  cwd: string;
  timeoutMs: number;
  signal: AbortSignal;
}

// Tempo que a CLI tem para sair depois do SIGTERM antes de receber SIGKILL.
const KILL_GRACE_MS = 2_000;

type ProcessEnd =
  | ({ status: "exited" } & CliExit)
  | { status: "not_found" }
  | { status: "spawn_failed"; message: string }
  | { status: "stopped" };

// Roda um comando com `input` no stdin e espera ele sair. Interrompido por `stop`, a saída é
// descartada: o resultado parcial nunca vira conclusão.
function runProcess(
  command: string,
  args: string[],
  { env, cwd, input, stop }: { env: NodeJS.ProcessEnv; cwd: string; input: string; stop: AbortSignal },
): Promise<ProcessEnd> {
  if (stop.aborted) return Promise.resolve({ status: "stopped" });
  return new Promise((resolve) => {
    const child = spawn(command, args, { env, cwd, stdio: ["pipe", "pipe", "pipe"] });
    let stopped = false;
    const onStop = () => {
      if (stopped || child.exitCode !== null) return;
      stopped = true;
      child.kill("SIGTERM");
      setTimeout(() => child.kill("SIGKILL"), KILL_GRACE_MS).unref();
    };
    stop.addEventListener("abort", onStop, { once: true });
    const settle = (end: ProcessEnd) => {
      stop.removeEventListener("abort", onStop);
      resolve(end);
    };

    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8").on("data", (chunk: string) => (stdout += chunk));
    child.stderr.setEncoding("utf8").on("data", (chunk: string) => (stderr += chunk));
    // O processo pode sair antes de ler todo o stdin; o resultado vem do código de saída.
    child.stdin.on("error", () => {});

    child.on("error", (error: NodeJS.ErrnoException) => {
      settle(error.code === "ENOENT" ? { status: "not_found" } : { status: "spawn_failed", message: error.message });
    });
    child.on("close", (exitCode, signal) => {
      settle(stopped ? { status: "stopped" } : { status: "exited", exitCode, signal, stdout, stderr });
    });
    child.stdin.end(input);
  });
}

type Failure = Exclude<GenerationOutcome, { status: "completed" }>;

// O ambiente da CLI, sem as chaves de API que ela usaria no lugar da conta com que está autenticada
// no host: uma chave esquecida no ambiente nunca vira cobrança por uso da API.
function cliEnvironment(env: NodeJS.ProcessEnv, { apiKeyVariables }: Provider, cwd: string): NodeJS.ProcessEnv {
  const kept = Object.entries(env).filter(([name]) => !apiKeyVariables.includes(name));
  return { ...Object.fromEntries(kept), PWD: cwd };
}

// Roda a CLI até ela sair por si; o que a impediu de sair (ou de começar) já é o desfecho.
async function exitOf(
  { cli, env, cwd, timeoutMs, signal }: CliCall,
  args: string[],
  input: string,
  stop: AbortSignal,
): Promise<{ exit: CliExit } | { failure: Failure }> {
  const notStarted = (reason: FailureReason, message: string): { failure: Failure } => ({
    failure: { status: "failed", error: { reason, exitCode: null, message }, usage: null },
  });
  const run = await runProcess(cli, args, { env: cliEnvironment(env, providers[cli], cwd), cwd, input, stop });
  switch (run.status) {
    case "stopped":
      return { failure: signal.aborted ? { status: "canceled" } : { status: "timed_out", timeoutMs } };
    case "not_found":
      return notStarted("cli_unavailable", `${cli} não foi encontrado no PATH do executor.`);
    case "spawn_failed":
      return notStarted("cli_error", run.message);
    case "exited":
      return { exit: run };
  }
}

const stopOf = ({ signal, timeoutMs }: CliCall) => AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]);

export async function runCli({ model, prompt, ...call }: CliCall & { model: string; prompt: string }): Promise<GenerationOutcome> {
  const stop = stopOf(call);
  const provider = providers[call.cli];
  // O prompt que vai por arquivo fica num diretório próprio, fora do diretório em que a CLI roda.
  const promptDir = provider.delivery.via === "file" ? await mkdtemp(path.join(tmpdir(), "probe-prompt-")) : undefined;
  try {
    const promptFile = promptDir ? path.join(promptDir, "prompt.txt") : null;
    if (promptFile) await writeFile(promptFile, prompt, { mode: 0o600 });
    const input = provider.delivery.via === "stdin" ? provider.delivery.content(prompt) : "";
    const run = await exitOf(call, provider.args(model, promptFile), input, stop);
    return "failure" in run ? run.failure : provider.outcome(run.exit);
  } finally {
    if (promptDir) await rm(promptDir, { recursive: true, force: true });
  }
}

// Os modelos que a CLI oferece à conta autenticada, só os que o executor aceitaria numa geração.
export async function listModels(call: CliCall): Promise<ModelListing> {
  const { args, input, read } = providers[call.cli].modelListing;
  const run = await exitOf(call, args, input, stopOf(call));
  if ("failure" in run) return run.failure;
  const failure = (reason: FailureReason, message: string): Failure => ({
    status: "failed",
    error: { reason, exitCode: run.exit.exitCode, message },
    usage: null,
  });
  if (run.exit.exitCode !== 0) return failure("cli_error", exitMessage(call.cli, run.exit));
  const models = read(run.exit.stdout).filter(({ id }) => isModel(id));
  if (models.length === 0) return failure("invalid_output", `${call.cli} não devolveu uma lista de modelos reconhecível.`);
  return { status: "completed", models };
}
