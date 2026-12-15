// Operações de geração que o executor aceita. Cada uma vira uma invocação fixa da CLI; o que vem
// do backend só preenche argumentos validados aqui.
export const operations = ["generate_text"] as const;
export type Operation = (typeof operations)[number];

// CLIs que o executor sabe chamar, pelo nome do executável. Gemini roda pelo `agy`.
export const clis = ["claude", "codex", "grok", "agy"] as const;
export type Cli = (typeof clis)[number];

export interface GenerationRequest {
  id: string;
  operation: Operation;
  cli: Cli;
  model: string;
  prompt: string;
}

export type RequestError =
  | "invalid_request"
  | "invalid_id"
  | "unknown_operation"
  | "unknown_cli"
  | "invalid_model"
  | "invalid_prompt";

export type ParseResult = { ok: true; request: GenerationRequest } | { ok: false; error: RequestError };

const idPattern = /^[A-Za-z0-9_-]{1,100}$/;
// Alias ("sonnet") ou nome completo ("claude-opus-5-5[1m]", "gpt-6-astra", "gemini-3.6-flash-low");
// começa por letra ou dígito, então nunca é lido como opção da CLI.
const modelPattern = /^[A-Za-z0-9][A-Za-z0-9._:[\]-]{0,99}$/;

export const isModel = (value: unknown): value is string => typeof value === "string" && modelPattern.test(value);

const isOperation = (value: unknown): value is Operation => operations.some((operation) => operation === value);
export const isCli = (value: unknown): value is Cli => clis.some((cli) => cli === value);

export function parseGenerationRequest(body: unknown): ParseResult {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { ok: false, error: "invalid_request" };
  const { id, operation, cli, model, prompt } = body as Record<string, unknown>;
  if (typeof id !== "string" || !idPattern.test(id)) return { ok: false, error: "invalid_id" };
  if (!isOperation(operation)) return { ok: false, error: "unknown_operation" };
  if (!isCli(cli)) return { ok: false, error: "unknown_cli" };
  if (!isModel(model)) return { ok: false, error: "invalid_model" };
  if (typeof prompt !== "string" || prompt.trim() === "") return { ok: false, error: "invalid_prompt" };
  return { ok: true, request: { id, operation, cli, model, prompt } };
}
