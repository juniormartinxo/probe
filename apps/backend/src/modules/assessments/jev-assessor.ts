import type { Assessor } from "./assessor.ts";
import { createHttpAssessor, isRecord, type Questions, type RawAnswers, type State } from "./http-assessor.ts";

// Endpoint da API do Jev. Fixo: só os testes apontam o Assessor para outro endereço.
export const JEV_ENDPOINT = "https://api.typesafe.ai/v1/systemone";

export interface AssessorSettings {
  url: string;
  apiKey: string | undefined;
  model: string;
  timeoutMs: number;
}

// O pedido e as respostas do contrato do Jev, que o Clef também segue.
export const jevBody = (model: string) => (state: State, questions: Questions) => ({ state, model, questions });

export const jevAnswers = (body: unknown): RawAnswers | undefined =>
  isRecord(body) && typeof body.model === "string" && isRecord(body.answers) ? { model: body.model, answers: body.answers } : undefined;

export const createJevAssessor = (settings: AssessorSettings): Assessor =>
  createHttpAssessor({
    ...settings,
    id: "jev",
    keyVariables: "TYPESAFE_API_KEY",
    modelVariable: "JEV_MODEL",
    maxQuestions: Infinity,
    body: jevBody(settings.model),
    answersFrom: jevAnswers,
  });
