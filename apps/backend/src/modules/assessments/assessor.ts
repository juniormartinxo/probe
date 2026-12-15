// Porta dos avaliadores (Jev, Clef e Decisions). As implementações reais chamam a API de cada um, em
// português (ADR 0001) e com a mesma rubrica (ADR 0013); nos testes, versões falsas as substituem.

import type { ItemKind, ItemStatement, ItemStatements } from "../process/constraints-and-preferences.ts";
import type { StagePoint } from "../process/stage-points.ts";
import type { Stage } from "../process/stage.ts";

export const assessorIds = ["jev", "clef", "decisions"] as const;

export type AssessorId = (typeof assessorIds)[number];

export const assessorNames: Record<AssessorId, string> = { jev: "Jev", clef: "Clef", decisions: "Decisions" };

export const isAssessorId = (value: unknown): value is AssessorId => assessorIds.some((id) => id === value);

// Respostas da primitiva Choice em toda Avaliação.
export const assessmentChoices = ["yes", "no", "insufficient"] as const;

export type AssessmentChoice = (typeof assessmentChoices)[number];

// Julgamento do avaliador como veio: a escolha mais provável, a distribuição entre as três e a confiança.
export interface Verdict {
  choice: AssessmentChoice;
  probabilities: Record<AssessmentChoice, number>;
  confidence: number;
}

// Resposta confirmada, como o avaliador a recebe.
export interface AssessedAnswer {
  // "2.1": Pergunta 1 do Bloco 2.
  ref: string;
  wording: string;
  answer: string;
}

// O que o avaliador recebe para avaliar, Ponto a Ponto, se as respostas confirmadas da Etapa os cobrem,
// com as Restrições e Preferências em vigor, que o usuário registrou.
export interface CoverageInput extends ItemStatements {
  stage: Stage;
  problemStatement: string;
  stagePoints: StagePoint[];
  answers: AssessedAnswer[];
}

// A Confirmação sobre a qual se avalia o impacto, como o avaliador a recebe: a síntese de um Bloco, com os
// Pontos que ela cobriu, ou a de uma Etapa, com os Pontos e as respostas confirmadas da Etapa.
export type ImpactedConfirmation =
  | { kind: "block_synthesis"; stage: Stage; blockNumber: number; synthesis: string; coveredStagePoints: StagePoint[] }
  | { kind: "stage"; stage: Stage; stagePoints: StagePoint[]; answers: AssessedAnswer[] };

// O que o avaliador recebe para avaliar se a Versão nova de uma resposta afeta uma Confirmação que
// dependia da Versão anterior.
export interface ImpactInput {
  problemStatement: string;
  confirmation: ImpactedConfirmation;
  question: { ref: string; wording: string };
  previousAnswer: string;
  newAnswer: string;
}

// O que o avaliador recebe para avaliar se uma Revisão de Restrição afeta uma Confirmação de Etapa que
// sustentava a Restrição revista: a retirada, a que a substituiu (se houver) e a nota do usuário.
export interface ConstraintImpactInput {
  problemStatement: string;
  confirmation: Extract<ImpactedConfirmation, { kind: "stage" }>;
  revision: { constraint: ItemStatement; replacement: { kind: ItemKind; item: ItemStatement } | null; note: string | null };
}

// Resposta confirmada num par avaliado quanto a conflito, com a Etapa da Pergunta.
export interface ConflictAnswer extends AssessedAnswer {
  stage: Stage;
}

// Par de respostas confirmadas: a que acabou de ser confirmada e outra já confirmada (ou outra do mesmo
// Bloco). `key` identifica o par no julgamento.
export interface ConflictPairInput {
  key: string;
  answer: ConflictAnswer;
  other: ConflictAnswer;
}

// Esclarecimento com que o usuário resolveu uma Pendência de conflito, com as duas respostas como
// estavam então.
export interface ConflictClarification {
  answers: [ConflictAnswer, ConflictAnswer];
  clarification: string;
}

// O que o avaliador recebe para avaliar, par a par, se respostas confirmadas são incompatíveis entre si, com
// as Restrições e Preferências em vigor e os esclarecimentos do usuário como contexto.
export interface ConflictInput extends ItemStatements {
  problemStatement: string;
  clarifications: ConflictClarification[];
  pairs: ConflictPairInput[];
}

// Opção aceita, como o avaliador a recebe: "O1", a primeira Opção registrada no Processo.
export interface AssessedOption {
  ref: string;
  statement: string;
  description: string | null;
}

// Restrição em vigor, como o avaliador a recebe: "R1", a primeira registrada no Processo.
export interface AssessedConstraint extends ItemStatement {
  ref: string;
}

// Par de uma Opção aceita e uma Restrição em vigor. `key` identifica o par no julgamento.
export interface OptionPairInput {
  key: string;
  option: AssessedOption;
  constraint: AssessedConstraint;
}

// O que o avaliador recebe para avaliar, par a par, se Opções violam Restrições. Só as Restrições vão como
// dado: uma Preferência não elimina Opção.
export interface OptionViolationInput {
  problemStatement: string;
  pairs: OptionPairInput[];
}

// A Escolha em vigor, como o avaliador a recebe: a Opção escolhida e o motivo de cada descarte.
export interface AssessedChoice {
  statement: string;
  description: string | null;
  discards: { statement: string; reason: string }[];
}

// O que o avaliador recebe para avaliar se um elemento do Plano de execução é compatível com a Escolha: o
// elemento como o usuário o escreveu, com o Ponto de E que ele cobre.
export interface PlanCompatibilityInput {
  problemStatement: string;
  chosenOption: AssessedChoice;
  element: Pick<StagePoint, "key" | "name" | "description"> & { text: string };
}

export type AssessorFailureReason =
  // A credencial do avaliador não está no ambiente do backend.
  | "assessor_not_configured"
  // Sem resposta, fora do ar, sobrecarregado ou sem responder no prazo.
  | "assessor_unavailable"
  | "assessor_unauthenticated"
  | "assessor_rate_limited"
  | "assessor_error"
  | "invalid_output";

export type AssessorOutcome<T> =
  // `model`: o modelo do avaliador que respondeu.
  | { status: "completed"; model: string; result: T }
  | { status: "failed"; reason: AssessorFailureReason; message: string };

// O desfecho de uma chamada ao Assessor, qualquer que seja ele: uma exceção vira falha do avaliador.
export const failureOnThrow = <T>(call: () => Promise<AssessorOutcome<T>>): Promise<AssessorOutcome<T>> =>
  call().catch(
    (error: unknown): AssessorOutcome<never> => ({
      status: "failed",
      reason: "assessor_error",
      message: error instanceof Error ? error.message : String(error),
    }),
  );

export interface Assessor {
  readonly id: AssessorId;
  // O modelo pedido em cada chamada.
  readonly model: string;
  // A credencial está no ambiente do backend.
  readonly configured: boolean;
  // Um julgamento para cada Ponto recebido, pela chave do Ponto.
  assessCoverage(input: CoverageInput): Promise<AssessorOutcome<Record<string, Verdict>>>;
  // Um julgamento: `yes`, a mudança afeta a Confirmação; `no`, não afeta.
  assessImpact(input: ImpactInput): Promise<AssessorOutcome<Verdict>>;
  // Um julgamento: `yes`, a Revisão de Restrição afeta a Confirmação da Etapa; `no`, não afeta.
  assessConstraintImpact(input: ConstraintImpactInput): Promise<AssessorOutcome<Verdict>>;
  // Um julgamento para cada par recebido, pela chave do par: `yes`, as respostas são incompatíveis.
  assessConflicts(input: ConflictInput): Promise<AssessorOutcome<Record<string, Verdict>>>;
  // Um julgamento para cada par recebido, pela chave do par: `yes`, a Opção viola a Restrição.
  assessOptions(input: OptionViolationInput): Promise<AssessorOutcome<Record<string, Verdict>>>;
  // Um julgamento: `yes`, o elemento do plano é compatível com a Escolha.
  assessPlan(input: PlanCompatibilityInput): Promise<AssessorOutcome<Verdict>>;
  // Uma pergunta mínima, só para saber se a credencial e o modelo respondem. Chamada paga: só por
  // ação explícita do usuário.
  testConnection(): Promise<AssessorOutcome<Verdict>>;
}

// O avaliador ativo, que faz as Avaliações pedidas a partir de agora; as já feitas guardam o seu.
export type ActiveAssessor = () => Promise<Assessor>;

// O que toda Avaliação grava sobre a chamada, concluída ou falha.
export const assessorColumns = (outcome: AssessorOutcome<unknown>, assessor: Assessor) => ({
  status: outcome.status,
  assessor: assessor.id,
  requestedModel: assessor.model,
  assessorModel: outcome.status === "completed" ? outcome.model : null,
  failureReason: outcome.status === "failed" ? outcome.reason : null,
  message: outcome.status === "failed" ? outcome.message : null,
});
