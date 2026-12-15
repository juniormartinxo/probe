import { existsSync } from "node:fs";
import type { FastifyInstance } from "fastify";
import { afterEach, describe, expect, it } from "vitest";
import { TOKEN, createTestExecutor, installFakeCli, removeTemporaryDirs, type Cli, type FakeCliBehavior } from "./support/test-executor.ts";

let executor: FastifyInstance | undefined;

afterEach(async () => {
  await executor?.close();
  executor = undefined;
  removeTemporaryDirs();
});

function startExecutor(cli: Cli, behavior: FakeCliBehavior, options: { timeoutMs?: number; env?: Record<string, string> } = {}) {
  const fake = installFakeCli(cli, behavior);
  executor = createTestExecutor({ pathDirs: [fake.dir], ...options });
  return fake;
}

const list = (cli: string, headers: Record<string, string> = { authorization: `Bearer ${TOKEN}` }) =>
  executor!.inject({ method: "GET", url: `/models/${cli}`, headers });

// A saída de cada CLI ao listar os modelos, como as instaladas a escrevem.
const output: Record<Cli, string> = {
  claude:
    JSON.stringify({
      type: "control_response",
      response: {
        subtype: "success",
        request_id: "models",
        response: {
          commands: [],
          models: [
            { value: "default", resolvedModel: "claude-opus-5-5", displayName: "Default (recommended)" },
            { value: "sonnet", resolvedModel: "claude-sonnet-5-5", displayName: "Sonnet 5.5" },
            { value: "claude-opus-5", resolvedModel: "claude-opus-5", displayName: "Opus 5" },
          ],
        },
      },
    }) + "\n",
  codex: JSON.stringify({
    models: [
      { slug: "gpt-reserve", display_name: "GPT-Reserve", visibility: "hide" },
      { slug: "gpt-6-luna", display_name: "GPT-6-Luna", visibility: "list" },
    ],
  }),
  grok: "You are logged in with grok.com.\n\nDefault model: grok-4.7\n\nAvailable models:\n  * grok-4.7 (default)\n  - grok-4.6\n",
  agy: "Fetching available models...\ngemini-4-neon-high\tGemini 4 Neon (High)\ngemini-4-neon-low\tGemini 4 Neon (Low)\n",
};

describe("models", () => {
  it.each([
    ["claude", [{ id: "sonnet", name: "Sonnet 5.5" }, { id: "claude-opus-5", name: "Opus 5" }]],
    ["codex", [{ id: "gpt-6-luna", name: "GPT-6-Luna" }]],
    ["grok", [{ id: "grok-4.7", name: "grok-4.7" }, { id: "grok-4.6", name: "grok-4.6" }]],
    ["agy", [{ id: "gemini-4-neon-high", name: "Gemini 4 Neon (High)" }, { id: "gemini-4-neon-low", name: "Gemini 4 Neon (Low)" }]],
  ] as const)("%s's are listed with the name it accepts and the one it shows", async (cli, models) => {
    startExecutor(cli, { stdout: output[cli] });

    const response = await list(cli);

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "completed", models });
  });

  it.each([
    ["codex", ["debug", "models"]],
    ["grok", ["models"]],
    ["agy", ["models"]],
  ] as const)("%s's come from its own listing command", async (cli, argv) => {
    const fake = startExecutor(cli, { stdout: output[cli] });

    await list(cli);

    expect(fake.invocation()).toMatchObject({ argv, stdin: "" });
  });

  it("claude's come from starting a session, without sending it any prompt", async () => {
    const claude = startExecutor("claude", { stdout: output.claude });

    await list("claude");

    const { argv, stdin } = claude.invocation()!;
    expect(stdin.trim().split("\n").map((line) => JSON.parse(line))).toEqual([
      { type: "control_request", request_id: "models", request: { subtype: "initialize" } },
    ]);
    expect(argv).toEqual(expect.arrayContaining(["--tools", "--strict-mcp-config", "--no-session-persistence", "--safe-mode"]));
  });

  it("are asked in an empty directory, with the account signed in on the host", async () => {
    const codex = startExecutor("codex", { stdout: output.codex }, { env: { OPENAI_API_KEY: "chave-esquecida" } });

    await list("codex");

    const { cwd, cwdEntries, envNames } = codex.invocation()!;
    expect(cwdEntries).toEqual([]);
    expect(existsSync(cwd)).toBe(false);
    expect(envNames).not.toContain("OPENAI_API_KEY");
  });

  it("leave out a name the executor would refuse in a generation", async () => {
    startExecutor("agy", { stdout: "--yolo\tNão é modelo\ngemini-4-neon-low\tGemini 4 Neon (Low)\n" });

    expect((await list("agy")).json().models).toEqual([{ id: "gemini-4-neon-low", name: "Gemini 4 Neon (Low)" }]);
  });

  it.each(["claude", "codex", "grok", "agy"] as const)("report an output of %s that has no models as invalid", async (cli) => {
    startExecutor(cli, { stdout: "Algo mudou nesta versão." });

    expect((await list(cli)).json()).toMatchObject({ status: "failed", error: { reason: "invalid_output", exitCode: 0 } });
  });

  it("report the CLI's failure with what it wrote", async () => {
    startExecutor("grok", { stderr: "Not signed in. Run: grok login\n", exitCode: 1 });

    expect((await list("grok")).json()).toMatchObject({
      status: "failed",
      error: { reason: "cli_error", exitCode: 1, message: "Not signed in. Run: grok login" },
    });
  });

  it("report a CLI that is not installed as unavailable", async () => {
    executor = createTestExecutor({ pathDirs: [] });

    expect((await list("agy")).json()).toMatchObject({ status: "failed", error: { reason: "cli_unavailable" } });
  });

  it("stop a CLI that takes too long", async () => {
    startExecutor("agy", { stdout: output.agy, delayMs: 30_000 }, { timeoutMs: 300 });

    expect((await list("agy")).json()).toEqual({ status: "timed_out", timeoutMs: 300 });
  });

  it("are refused for a CLI that is not supported, and without the credential", async () => {
    const claude = startExecutor("claude", { stdout: output.claude });

    expect((await list("bash")).statusCode).toBe(400);
    expect((await list("claude", {})).statusCode).toBe(401);
    expect(claude.invocation()).toBeUndefined();
  });
});
