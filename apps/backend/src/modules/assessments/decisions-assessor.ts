import { assessmentChoices, type Assessor } from "./assessor.ts";
import { createHttpAssessor, isRecord, type Questions, type State } from "./http-assessor.ts";
import type { AssessorSettings } from "./jev-assessor.ts";

// Endpoint da API Decisions da OpenAI. Fixo: só os testes apontam o Assessor para outro endereço.
export const DECISIONS_ENDPOINT = "https://api.openai.com/v1/decisions";

// O estado vai como texto JSON: a API não aceita um objeto no topo de `input`.
const decisionsBody = (model: string) => (state: State, questions: Questions) => ({
  model,
  input: JSON.stringify(state),
  questions: Object.entries(questions).map(([name, { type, instructions, criteria }]) => ({
    type,
    name,
    instructions,
    choices: assessmentChoices.map((value) => ({ value, description: criteria[value] })),
  })),
});

// A distribuição vem em lista; no formato comum, é um objeto por escolha. Uma lista com escolha
// repetida ou malformada não vira distribuição, e a validação comum a recusa.
function distribution(probabilities: unknown): Record<string, unknown> | undefined {
  if (!Array.isArray(probabilities) || probabilities.length !== assessmentChoices.length) return undefined;
  if (!probabilities.every((item) => isRecord(item) && typeof item.value === "string")) return undefined;
  return Object.fromEntries(probabilities.map(({ value, probability }) => [value, probability]));
}

// Decisions: perguntas e respostas em lista, pelo nome. Uma recusa (`type: "refusal"`) segue como
// veio, e a validação comum a trata como pergunta sem julgamento: nenhuma escolha é inferida dela.
export const createDecisionsAssessor = (settings: AssessorSettings): Assessor =>
  createHttpAssessor({
    ...settings,
    id: "decisions",
    keyVariables: "OPENAI_API_KEY",
    modelVariable: "DECISIONS_MODEL",
    maxQuestions: 400,
    body: decisionsBody(settings.model),
    answersFrom(body) {
      if (!isRecord(body) || typeof body.model !== "string" || !Array.isArray(body.answers)) return undefined;
      const answers = body.answers.filter(isRecord).map((answer) => [answer.name, { ...answer, probabilities: distribution(answer.probabilities) }]);
      return { model: body.model, answers: Object.fromEntries(answers) };
    },
  });
