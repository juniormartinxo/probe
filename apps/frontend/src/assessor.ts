import type { AssessorFailureReason, AssessorId } from "./api";

const assessorNames: Record<AssessorId, string> = { jev: "Jev", clef: "Clef", decisions: "Decisions" };

export function assessorName(assessor: AssessorId): string {
  return assessorNames[assessor];
}

// Por que a Avaliação falhou, nos termos do avaliador que a recebeu.
const failureText: Record<AssessorFailureReason, (name: string) => string> = {
  assessor_not_configured: (name) => `A credencial do ${name} não está configurada no backend.`,
  assessor_unavailable: (name) => `O ${name} está indisponível. Você pode ativar outro avaliador na Configuração.`,
  assessor_unauthenticated: (name) => `O ${name} recusou a credencial configurada.`,
  assessor_rate_limited: (name) => `O ${name} atingiu o limite de uso. Você pode ativar outro avaliador na Configuração.`,
  assessor_error: (name) => `O ${name} recusou a Avaliação.`,
  invalid_output: (name) => `A resposta do ${name} veio fora do formato esperado.`,
};

export function assessmentProblem({ assessor, failureReason }: { assessor: AssessorId; failureReason: AssessorFailureReason | null }): string {
  return failureReason ? failureText[failureReason](assessorName(assessor)) : "A Avaliação falhou.";
}

// As variáveis do .env.local que dão credencial a cada avaliador.
export const assessorKeyVariables: Record<AssessorId, string[]> = {
  jev: ["TYPESAFE_API_KEY"],
  clef: ["CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN"],
  decisions: ["OPENAI_API_KEY"],
};
