import {
  exitMessage,
  failed,
  invalidOutput,
  isRecord,
  jsonLines,
  numberOrNull,
  parseJson,
  type CliExit,
  type CliModel,
  type GenerationOutcome,
  type Provider,
  type Usage,
} from "./provider.ts";

function usageFrom(result: Record<string, unknown>): Usage | null {
  const usage = isRecord(result.usage) ? result.usage : undefined;
  if (!usage && result.total_cost_usd === undefined) return null;
  return {
    inputTokens: numberOrNull(usage?.input_tokens),
    outputTokens: numberOrNull(usage?.output_tokens),
    cacheCreationInputTokens: numberOrNull(usage?.cache_creation_input_tokens),
    cacheReadInputTokens: numberOrNull(usage?.cache_read_input_tokens),
    costUsd: numberOrNull(result.total_cost_usd),
  };
}

function parseResult(stdout: string): Record<string, unknown> | undefined {
  const parsed = parseJson(stdout);
  return isRecord(parsed) && parsed.type === "result" ? parsed : undefined;
}

// Só uma saída JSON de resultado, sem erro e com código 0, conta como conclusão.
function outcome(exit: CliExit): GenerationOutcome {
  const result = parseResult(exit.stdout);
  const usage = result ? usageFrom(result) : null;
  const resultText = typeof result?.result === "string" ? result.result : undefined;
  if (exit.exitCode !== 0 || result?.is_error === true) {
    return failed("cli_error", exit, resultText || exitMessage("claude", exit), usage);
  }
  if (resultText === undefined) return failed("invalid_output", exit, invalidOutput("claude"), usage);
  return { status: "completed", output: resultText, usage };
}

// A resposta da inicialização traz os modelos da conta. "default" fica de fora: ele muda sozinho, e a
// Tentativa precisa registrar qual modelo usou.
function readModels(stdout: string): CliModel[] {
  const event = jsonLines(stdout).find((line) => line.type === "control_response");
  const response = isRecord(event?.response) && isRecord(event.response.response) ? event.response.response : {};
  const models = Array.isArray(response.models) ? response.models.filter(isRecord) : [];
  return models.flatMap(({ value, displayName }) =>
    typeof value === "string" && value !== "default"
      ? [{ id: value, name: typeof displayName === "string" ? displayName : value }]
      : [],
  );
}

// Claude Code: modo não interativo, saída JSON (traz o consumo) e nada além de gerar texto: sem
// ferramentas embutidas, sem servidores MCP, sem skills e sem gravar a sessão em disco. O modo
// seguro deixa de fora as personalizações do usuário (CLAUDE.md global, hooks, plugins), mantendo
// autenticação e modelo. O prompt vai pelo stdin.
export const claude: Provider = {
  args: (model) => [
    "-p",
    "--output-format",
    "json",
    "--model",
    model,
    "--tools",
    "",
    "--strict-mcp-config",
    "--disable-slash-commands",
    "--no-session-persistence",
    "--safe-mode",
  ],
  delivery: { via: "stdin", content: (prompt) => prompt },
  apiKeyVariables: ["ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN"],
  // O claude não tem um comando que liste modelos; ele os informa ao iniciar uma sessão em
  // stream-json, que termina aqui sem receber nenhum prompt.
  modelListing: {
    args: [
      "-p",
      "--input-format",
      "stream-json",
      "--output-format",
      "stream-json",
      "--verbose",
      "--tools",
      "",
      "--strict-mcp-config",
      "--disable-slash-commands",
      "--no-session-persistence",
      "--safe-mode",
    ],
    input: `${JSON.stringify({ type: "control_request", request_id: "models", request: { subtype: "initialize" } })}\n`,
    read: readModels,
  },
  outcome,
};
