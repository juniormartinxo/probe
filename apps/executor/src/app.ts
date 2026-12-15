import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import Fastify, { type FastifyInstance } from "fastify";
import { listModels, runCli } from "./cli.ts";
import type { Config } from "./config.ts";
import { credentialChecker } from "./credential.ts";
import { isCli, parseGenerationRequest, type Cli } from "./generation-request.ts";

export type ExecutorOptions = Pick<Config, "token" | "timeoutMs" | "cliEnv">;

// Listar modelos não gera nada; uma CLI que passa disso está travada.
const MODEL_LISTING_TIMEOUT_MS = 30_000;

// Diretório vazio por chamada: a CLI não acha instruções nem configuração de projeto por perto.
async function inEmptyDirectory<T>(cli: Cli, run: (cwd: string) => Promise<T>): Promise<T> {
  const cwd = await mkdtemp(path.join(tmpdir(), `probe-${cli}-`));
  try {
    return await run(cwd);
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
}

export function buildApp(options: ExecutorOptions, appOptions: { logger?: boolean } = {}): FastifyInstance {
  const app = Fastify({ logger: appOptions.logger ?? false });
  const hasCredential = credentialChecker(options.token);
  // Gerações em andamento, pelo id que o backend deu à solicitação.
  const running = new Map<string, AbortController>();
  const listings = new Set<AbortController>();

  // Ao encerrar, nenhuma CLI fica rodando sem alguém para receber o resultado.
  app.addHook("preClose", async () => {
    for (const cancellation of [...running.values(), ...listings]) cancellation.abort();
  });

  app.get("/health", async () => ({ status: "ok" }));

  // Tudo o que aciona a CLI exige a credencial técnica combinada com o backend.
  app.register(async (generations) => {
    generations.addHook("onRequest", async (request, reply) => {
      if (!hasCredential(request.headers.authorization)) return reply.code(401).send({ error: "credential_required" });
    });

    generations.post("/generations", async (request, reply) => {
      const parsed = parseGenerationRequest(request.body);
      if (!parsed.ok) return reply.code(400).send({ error: parsed.error });
      const { id, cli, model, prompt } = parsed.request;
      if (running.has(id)) return reply.code(409).send({ error: "generation_in_progress" });

      const cancellation = new AbortController();
      running.set(id, cancellation);
      // Se o backend largar a conexão, ninguém vai receber o resultado: a CLI é interrompida.
      reply.raw.on("close", () => {
        if (!reply.raw.writableFinished) cancellation.abort();
      });
      try {
        const outcome = await inEmptyDirectory(cli, (cwd) =>
          runCli({
            cli,
            model,
            prompt,
            env: options.cliEnv,
            cwd,
            timeoutMs: options.timeoutMs,
            signal: cancellation.signal,
          }),
        );
        return { id, ...outcome };
      } finally {
        running.delete(id);
      }
    });

    // Os modelos que a CLI oferece à conta autenticada no host.
    generations.get<{ Params: { cli: string } }>("/models/:cli", async (request, reply) => {
      const { cli } = request.params;
      if (!isCli(cli)) return reply.code(400).send({ error: "unknown_cli" });
      const cancellation = new AbortController();
      listings.add(cancellation);
      reply.raw.on("close", () => {
        if (!reply.raw.writableFinished) cancellation.abort();
      });
      const timeoutMs = Math.min(options.timeoutMs, MODEL_LISTING_TIMEOUT_MS);
      try {
        return await inEmptyDirectory(cli, (cwd) =>
          listModels({ cli, env: options.cliEnv, cwd, timeoutMs, signal: cancellation.signal }),
        );
      } finally {
        listings.delete(cancellation);
      }
    });

    generations.post<{ Params: { id: string } }>("/generations/:id/cancel", async (request, reply) => {
      const { id } = request.params;
      const cancellation = running.get(id);
      if (!cancellation) return reply.code(404).send({ error: "generation_not_running" });
      cancellation.abort();
      return reply.code(202).send({ id, status: "canceling" });
    });
  });

  return app;
}
