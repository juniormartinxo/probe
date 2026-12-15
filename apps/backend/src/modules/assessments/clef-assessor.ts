import type { Assessor } from "./assessor.ts";
import { createHttpAssessor, isRecord } from "./http-assessor.ts";
import { jevAnswers, jevBody, type AssessorSettings } from "./jev-assessor.ts";

// Endpoint do Clef no Workers AI: o endereço leva a conta da Cloudflare e o modelo.
const clefEndpoint = (accountId: string, model: string): string =>
  `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/@cf/cloudflare/${encodeURIComponent(model)}`;

export interface ClefSettings extends Omit<AssessorSettings, "url"> {
  accountId: string | undefined;
  // Só os testes apontam o Assessor para outro endereço.
  url?: string;
}

// Clef: o contrato do Jev dentro do envelope da Cloudflare (`result`, `success`, `errors`). A
// credencial são a conta e o token: sem um dos dois, nenhuma Avaliação é enviada.
export const createClefAssessor = ({ accountId, apiKey, ...settings }: ClefSettings): Assessor =>
  createHttpAssessor({
    ...settings,
    url: settings.url ?? clefEndpoint(accountId ?? "", settings.model),
    apiKey: accountId ? apiKey : undefined,
    id: "clef",
    keyVariables: "CLOUDFLARE_ACCOUNT_ID e CLOUDFLARE_API_TOKEN",
    modelVariable: "CLEF_MODEL",
    maxQuestions: 64,
    body: jevBody(settings.model),
    answersFrom: (body) => (isRecord(body) && body.success === true ? jevAnswers(body.result) : undefined),
  });
