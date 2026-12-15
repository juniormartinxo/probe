import {
  assessmentChoices,
  assessorNames,
  type AssessmentChoice,
  type Assessor,
  type AssessorFailureReason,
  type AssessorId,
  type AssessorOutcome,
  type Verdict,
} from "./assessor.ts";
import { conflictRequest } from "./conflict-rubric.ts";
import { coverageRequest, type ChoiceQuestion } from "./coverage-rubric.ts";
import { constraintImpactRequest, IMPACT_KEY, impactRequest } from "./impact-rubric.ts";
import { optionRequest } from "./option-rubric.ts";
import { PLAN_KEY, planRequest } from "./plan-rubric.ts";

export type State = Record<string, unknown>;
export type Questions = Record<string, ChoiceQuestion>;

// As respostas de uma chamada no formato comum: um objeto por chave de pergunta, ainda não validado.
export interface RawAnswers {
  model: string;
  answers: Record<string, unknown>;
}

// O que muda de um avaliador para outro: onde e com que chave se chama, e o formato do pedido e da
// resposta. As rubricas, a validação e as falhas são comuns.
export interface AssessorProtocol {
  id: AssessorId;
  model: string;
  url: string;
  // A credencial, só no ambiente do backend; sem ela, nenhuma Avaliação é enviada.
  apiKey: string | undefined;
  // As variáveis de ambiente que o usuário confere quando falta a credencial ou ela é recusada.
  keyVariables: string;
  modelVariable: string;
  timeoutMs: number;
  // Quantas perguntas a API aceita por chamada; acima disso, a Avaliação se divide em chamadas.
  maxQuestions: number;
  body(state: State, questions: Questions): unknown;
  // `undefined`: a resposta não traz o modelo ou as respostas.
  answersFrom(body: unknown): RawAnswers | undefined;
}

// As probabilidades somam 1 a menos do arredondamento.
const SUM_TOLERANCE = 1e-6;

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isUnit = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1;

const isChoice = (value: unknown): value is AssessmentChoice => assessmentChoices.some((choice) => choice === value);

// Um julgamento Choice completo e coerente, ou nada: nenhuma escolha é inferida de texto.
function verdictFrom(value: unknown): Verdict | undefined {
  if (!isRecord(value) || value.type !== "choice" || !isChoice(value.choice) || !isUnit(value.confidence)) return undefined;
  const { probabilities } = value;
  if (!isRecord(probabilities) || Object.keys(probabilities).some((key) => !isChoice(key))) return undefined;
  const values = assessmentChoices.map((choice) => probabilities[choice]);
  if (!values.every(isUnit)) return undefined;
  if (Math.abs(values.reduce((sum, item) => sum + item, 0) - 1) > SUM_TOLERANCE) return undefined;
  return {
    choice: value.choice,
    probabilities: { yes: values[0]!, no: values[1]!, insufficient: values[2]! },
    confidence: value.confidence,
  };
}

const failed = (reason: AssessorFailureReason, message: string) => ({ status: "failed", reason, message }) as const;

// O corpo de erro do provedor não é repetido: pode ecoar o pedido.
function httpFailure(status: number, { id, model, keyVariables, modelVariable }: AssessorProtocol): AssessorOutcome<never> {
  const name = assessorNames[id];
  if (status === 401 || status === 403) return failed("assessor_unauthenticated", `O ${name} recusou a credencial (HTTP ${status}). Confira ${keyVariables}.`);
  if (status === 429) return failed("assessor_rate_limited", `O ${name} recusou por limite de uso ou de capacidade (HTTP 429). Tente de novo mais tarde.`);
  if (status >= 500) return failed("assessor_unavailable", `O ${name} está indisponível ou sobrecarregado (HTTP ${status}).`);
  return failed("assessor_error", `O ${name} recusou a Avaliação com o modelo ${model} (HTTP ${status}). Confira ${modelVariable}.`);
}

// O julgamento da pergunta única de uma Avaliação, pela chave dela.
const single = (outcome: AssessorOutcome<Record<string, Verdict>>, key: string): AssessorOutcome<Verdict> =>
  outcome.status === "completed" ? { ...outcome, result: outcome.result[key]! } : outcome;

const TEST_KEY = "teste";

// Pergunta mínima do teste de conexão, com resposta conhecida.
const testRequest = {
  state: { frase: "A reunião é na terça-feira." },
  questions: {
    [TEST_KEY]: {
      type: "choice",
      instructions: "A frase diz em que dia é a reunião?",
      criteria: { yes: "A frase diz o dia.", no: "A frase não diz o dia.", insufficient: "Não dá para saber." },
    },
  } satisfies Questions,
};

// Assessor real: um POST à API por Avaliação (ou por grupo de perguntas, quando passam do limite da
// API), sem SDK e sem novas tentativas automáticas; uma nova tentativa depende do usuário.
export function createHttpAssessor(protocol: AssessorProtocol): Assessor {
  const { id, model, url, apiKey, keyVariables, timeoutMs, maxQuestions } = protocol;
  const name = assessorNames[id];

  // Um julgamento válido para cada pergunta enviada, pela chave, ou a falha.
  async function call(state: State, questions: Questions): Promise<AssessorOutcome<Record<string, Verdict>>> {
    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
        body: JSON.stringify(protocol.body(state, questions)),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      const timedOut = error instanceof Error && error.name === "TimeoutError";
      return failed(
        "assessor_unavailable",
        timedOut
          ? `O ${name} não respondeu em ${Math.round(timeoutMs / 1000)} s.`
          : `Não foi possível falar com o ${name} em ${new URL(url).origin}.`,
      );
    }
    if (!response.ok) return httpFailure(response.status, protocol);
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      return failed("invalid_output", `A resposta do ${name} não veio em JSON.`);
    }
    const raw = protocol.answersFrom(body);
    if (!raw) return failed("invalid_output", `A resposta do ${name} veio sem o modelo ou sem as respostas.`);
    const result: Record<string, Verdict> = {};
    const invalid: string[] = [];
    for (const key of Object.keys(questions)) {
      const verdict = verdictFrom(raw.answers[key]);
      if (verdict) result[key] = verdict;
      else invalid.push(key);
    }
    if (invalid.length > 0) return failed("invalid_output", `O ${name} não devolveu um julgamento válido para: ${invalid.join(", ")}.`);
    return { status: "completed", model: raw.model, result };
  }

  // Uma chamada falha faz a Avaliação inteira falhar: nunca há julgamento parcial.
  async function ask({ state, questions }: { state: State; questions: Questions }): Promise<AssessorOutcome<Record<string, Verdict>>> {
    if (!apiKey) {
      return failed("assessor_not_configured", `${keyVariables}: credencial do ${name} não definida no backend; defina-a no .env.local e reinicie (make up).`);
    }
    const entries = Object.entries(questions);
    const result: Record<string, Verdict> = {};
    let answeredBy = model;
    for (let start = 0; start < entries.length; start += maxQuestions) {
      const outcome = await call(state, Object.fromEntries(entries.slice(start, start + maxQuestions)));
      if (outcome.status !== "completed") return outcome;
      answeredBy = outcome.model;
      Object.assign(result, outcome.result);
    }
    return { status: "completed", model: answeredBy, result };
  }

  return {
    id,
    model,
    configured: apiKey !== undefined,
    assessCoverage: (input) => ask(coverageRequest(input)),
    assessImpact: async (input) => single(await ask(impactRequest(input)), IMPACT_KEY),
    assessConstraintImpact: async (input) => single(await ask(constraintImpactRequest(input)), IMPACT_KEY),
    assessConflicts: (input) => ask(conflictRequest(input)),
    assessOptions: (input) => ask(optionRequest(input)),
    assessPlan: async (input) => single(await ask(planRequest(input)), PLAN_KEY),
    testConnection: async () => single(await ask(testRequest), TEST_KEY),
  };
}
