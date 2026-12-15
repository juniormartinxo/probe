import http from "node:http";
import type { Assistant, AssistantOutcome, AttemptContext, CliModel, FailureReason, Usage } from "./assistant.ts";
import { resolutionQuestionPrompt, parseResolutionQuestion } from "./formulate-resolution-question.ts";
import { blockPrompt, parseGeneratedBlock } from "./generate-block.ts";
import { optionsPrompt, parseGeneratedOptions } from "./propose-options.ts";
import { parseRecommendation, recommendationPrompt } from "./recommend-option.ts";
import { parseStatementProposal, refinementPrompt } from "./refine-problem-statement.ts";
import { parseGeneratedSynthesis, synthesisPrompt } from "./synthesize-block.ts";

export interface ExecutorSettings {
  url: string;
  // Credencial técnica combinada com o executor; sem ela, nenhuma geração é enviada.
  token: string | undefined;
  // Quanto o backend espera por uma geração antes de dá-la por interrompida. Fica acima do tempo
  // máximo do executor, que normalmente encerra a CLI e responde "timed_out" antes.
  deadlineMs: number;
}

const HEALTH_TIMEOUT_MS = 5_000;

// Acima dos 30 s que o executor dá a uma CLI para listar os modelos.
const MODEL_LISTING_DEADLINE_MS = 40_000;

// Prompt do teste de conexão: o menor pedido que ainda passa pela CLI e pelo modelo.
export const CONNECTION_TEST_PROMPT = "Teste de conexão do PROBE. Responda apenas: ok";

// Pela conexão não dá para saber se o executor chegou a receber uma geração (no WSL, uma porta
// sem serviço também aceita e derruba a conexão). Por isso o executor é consultado antes: se não
// responde, a geração não é enviada; se cai depois, a geração fica interrompida.
async function isReachable(url: string): Promise<boolean> {
  try {
    const response = await fetch(new URL("/health", url), { signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS) });
    return response.ok;
  } catch {
    return false;
  }
}

type Response = { status: number; body: unknown };

type Sent = { ok: true; response: Response } | { ok: false; outcome: AssistantOutcome<never> };

// node:http em vez de fetch: o fetch do Node desiste de esperar a resposta depois de 300 s, o
// mesmo tempo máximo padrão de uma geração no executor. O prazo do backend é `deadline`.
function send(
  method: "GET" | "POST",
  url: URL,
  token: string,
  body: unknown,
  { signal, deadline }: { signal: AbortSignal; deadline: AbortSignal },
): Promise<Sent> {
  return new Promise((resolve) => {
    const payload = body === undefined ? undefined : JSON.stringify(body);
    const request = http.request(url, {
      method,
      headers: {
        authorization: `Bearer ${token}`,
        ...(payload !== undefined && { "content-type": "application/json", "content-length": Buffer.byteLength(payload) }),
      },
      signal: AbortSignal.any([signal, deadline]),
    });
    // A conexão pode cair antes da resposta ou no meio dela; o resultado da geração fica desconhecido.
    const fail = (error: Error) => {
      if (signal.aborted) return resolve({ ok: false, outcome: { status: "canceled" } });
      const message = deadline.aborted
        ? "O executor não respondeu dentro do prazo do backend; o resultado não foi recebido."
        : `A conexão com o executor caiu: ${error.message}`;
      resolve({ ok: false, outcome: { status: "interrupted", message } });
    };
    request.on("response", (response) => {
      let text = "";
      response.setEncoding("utf8");
      response.on("data", (chunk: string) => (text += chunk));
      response.on("error", fail);
      response.on("aborted", () => fail(new Error("resposta incompleta")));
      response.on("end", () => {
        if (!response.complete) return fail(new Error("resposta incompleta"));
        let parsed: unknown;
        try {
          parsed = JSON.parse(text);
        } catch {
          parsed = undefined;
        }
        resolve({ ok: true, response: { status: response.statusCode ?? 0, body: parsed } });
      });
    });
    request.on("error", fail);
    request.end(payload);
  });
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const numberOrNull = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : null);

function usageFrom(value: unknown): Usage | null {
  if (!isRecord(value)) return null;
  return {
    inputTokens: numberOrNull(value.inputTokens),
    outputTokens: numberOrNull(value.outputTokens),
    cacheCreationInputTokens: numberOrNull(value.cacheCreationInputTokens),
    cacheReadInputTokens: numberOrNull(value.cacheReadInputTokens),
    costUsd: numberOrNull(value.costUsd),
  };
}

const relayedReasons = ["cli_unavailable", "invalid_output"] as const;

const isRelayedReason = (reason: unknown): reason is (typeof relayedReasons)[number] =>
  relayedReasons.some((relayed) => relayed === reason);

// Das falhas da CLI, o executor só distingue "a CLI falhou"; limite de uso e autenticação são
// lidos da mensagem, nos termos que as quatro CLIs usam.
function cliFailureReason(reason: unknown, message: string): FailureReason {
  if (isRelayedReason(reason)) return reason;
  if (/\b429\b|rate[_ ]?limit|usage limit|resource[_ ]exhausted|quota/i.test(message)) return "cli_rate_limited";
  if (/\b401\b|invalid api key|\/login|not logged in|not signed in|authenticat|oauth token/i.test(message)) {
    return "cli_unauthenticated";
  }
  return "cli_error";
}

// `read` tira o resultado de uma resposta concluída; undefined é uma resposta fora do contrato.
function outcomeOf<T>(
  { status, body }: Response,
  read: (body: Record<string, unknown>) => T | undefined,
): AssistantOutcome<T> {
  const executorError = (detail: string): AssistantOutcome<T> => ({
    status: "failed",
    reason: "executor_error",
    message: `O executor recusou a solicitação (${detail}).`,
    usage: null,
  });
  if (status !== 200 || !isRecord(body)) {
    const code = isRecord(body) && typeof body.error === "string" ? ` ${body.error}` : "";
    return executorError(`HTTP ${status}${code}`);
  }
  switch (body.status) {
    case "completed": {
      const result = read(body);
      if (result === undefined) return executorError("resultado sem saída");
      return { status: "completed", result, usage: usageFrom(body.usage) };
    }
    case "failed": {
      const error = isRecord(body.error) ? body.error : {};
      const message = typeof error.message === "string" ? error.message : "A CLI falhou.";
      return { status: "failed", reason: cliFailureReason(error.reason, message), message, usage: usageFrom(body.usage) };
    }
    case "timed_out":
      return { status: "timed_out" };
    case "canceled":
      return { status: "canceled" };
    default:
      return executorError("desfecho desconhecido");
  }
}

const outputFrom = ({ output }: Record<string, unknown>) => (typeof output === "string" ? output : undefined);

const isCliModel = (value: unknown): value is CliModel =>
  isRecord(value) && typeof value.id === "string" && typeof value.name === "string";

const modelsFrom = ({ models }: Record<string, unknown>) =>
  Array.isArray(models) && models.every(isCliModel) ? models.map(({ id, name }) => ({ id, name })) : undefined;

export function createExecutorAssistant({ url, token, deadlineMs }: ExecutorSettings): Assistant {
  // Uma chamada ao executor, do envio ao desfecho.
  async function call<T>(
    { method, path, body, deadlineMs, signal }: {
      method: "GET" | "POST";
      path: string;
      body?: unknown;
      deadlineMs: number;
      signal: AbortSignal;
    },
    read: (body: Record<string, unknown>) => T | undefined,
  ): Promise<AssistantOutcome<T>> {
    if (!token) {
      return {
        status: "failed",
        reason: "executor_unavailable",
        message: "PROBE_EXECUTOR_TOKEN não definida no backend; defina-a no .env.local e reinicie (make up).",
        usage: null,
      };
    }
    if (!(await isReachable(url))) {
      return {
        status: "failed",
        reason: "executor_unavailable",
        message: `O executor não respondeu em ${url}. Ele está rodando (make executor)?`,
        usage: null,
      };
    }
    const sent = await send(method, new URL(path, url), token, body, {
      signal,
      deadline: AbortSignal.timeout(deadlineMs),
    });
    return sent.ok ? outcomeOf(sent.response, read) : sent.outcome;
  }

  function generateText(prompt: string, { id, cli, model, signal }: AttemptContext): Promise<AssistantOutcome<string>> {
    const body = { id, operation: "generate_text", cli, model, prompt };
    return call({ method: "POST", path: "/generations", body, deadlineMs, signal }, outputFrom);
  }

  // Gera o texto e o lê no formato da operação; o que não se lê nunca chega como concluído.
  async function generate<T>(
    prompt: string,
    parse: (output: string) => T | undefined,
    context: AttemptContext,
  ): Promise<AssistantOutcome<T>> {
    const outcome = await generateText(prompt, context);
    if (outcome.status !== "completed") return outcome;
    const result = parse(outcome.result);
    if (!result) {
      return {
        status: "failed",
        reason: "invalid_output",
        message: "A resposta da IA veio incompleta ou fora do formato esperado.",
        usage: outcome.usage,
      };
    }
    return { status: "completed", result, usage: outcome.usage };
  }

  return {
    refineProblemStatement({ originalDescription }, context) {
      return generate(refinementPrompt(originalDescription), parseStatementProposal, context);
    },
    generateBlock(input, context) {
      return generate(blockPrompt(input), (output) => parseGeneratedBlock(output, input), context);
    },
    synthesizeBlock(input, context) {
      return generate(synthesisPrompt(input), (output) => parseGeneratedSynthesis(output, input), context);
    },
    formulateResolutionQuestion(input, context) {
      return generate(resolutionQuestionPrompt(input), parseResolutionQuestion, context);
    },
    proposeOptions(input, context) {
      return generate(optionsPrompt(input), (output) => parseGeneratedOptions(output, input), context);
    },
    recommendOption(input, context) {
      return generate(recommendationPrompt(input), (output) => parseRecommendation(output, input), context);
    },
    testConnection(context) {
      // Qualquer resposta não vazia mostra que a CLI respondeu com o modelo pedido.
      return generate(CONNECTION_TEST_PROMPT, (output) => output.trim() || undefined, context);
    },
    listModels(cli, signal) {
      return call({ method: "GET", path: `/models/${cli}`, deadlineMs: MODEL_LISTING_DEADLINE_MS, signal }, modelsFrom);
    },
  };
}
