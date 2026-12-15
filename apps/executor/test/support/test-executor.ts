import { chmodSync, copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app.ts";

export const TOKEN = "credencial-de-teste-0123456789abcdef";

export type Cli = "claude" | "codex" | "grok" | "agy";

export interface FakeCliBehavior {
  stdout?: string;
  stderr?: string;
  exitCode?: number;
  delayMs?: number;
  killSignal?: NodeJS.Signals;
}

export interface Invocation {
  argv: string[];
  stdin: string;
  // Arquivo passado em `--prompt-file`, como estava quando a CLI rodou.
  promptFile: { path: string; content: string } | null;
  cwd: string;
  cwdEntries: string[];
  pid: number;
  // Nomes das variáveis de ambiente que a CLI recebeu.
  envNames: string[];
}

export interface FakeCli {
  dir: string;
  invocation(): Invocation | undefined;
}

const temporaryDirs: string[] = [];

export function removeTemporaryDirs(): void {
  for (const dir of temporaryDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
}

// Põe uma CLI falsa num diretório próprio; o executor a encontra pelo PATH.
export function installFakeCli(cli: Cli, behavior: FakeCliBehavior): FakeCli {
  const dir = mkdtempSync(path.join(tmpdir(), `probe-fake-${cli}-`));
  temporaryDirs.push(dir);
  const executable = path.join(dir, cli);
  copyFileSync(new URL("./fake-cli.cjs", import.meta.url), executable);
  chmodSync(executable, 0o755);
  writeFileSync(path.join(dir, "behavior.json"), JSON.stringify(behavior));
  const invocationFile = path.join(dir, "invocation.json");
  return {
    dir,
    invocation: () => (existsSync(invocationFile) ? JSON.parse(readFileSync(invocationFile, "utf8")) : undefined),
  };
}

// Saída de `claude -p --output-format json` bem-sucedida.
export function claudeResult(result: string, extra: Record<string, unknown> = {}): string {
  return JSON.stringify({ type: "result", subtype: "success", is_error: false, result, ...extra });
}

// O PATH do executor tem só os diretórios dados e o do node (as CLIs falsas são scripts node),
// para que nenhum teste alcance as CLIs reais instaladas na máquina.
export function createTestExecutor(options: {
  pathDirs: string[];
  timeoutMs?: number;
  env?: Record<string, string>;
}): FastifyInstance {
  const PATH = [...options.pathDirs, path.dirname(process.execPath)].join(path.delimiter);
  return buildApp({
    token: TOKEN,
    timeoutMs: options.timeoutMs ?? 10_000,
    cliEnv: { ...process.env, ...options.env, PATH },
  });
}

export async function waitFor(condition: () => boolean, timeoutMs = 5_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (!condition()) {
    if (Date.now() > deadline) throw new Error("Condição não atingida a tempo.");
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}
