export type Stage = "P" | "R" | "O" | "B" | "E";

export type ProcessStatus = "open" | "finalized";

export interface Process {
  id: string;
  originalDescription: string;
  status: ProcessStatus;
  currentStage: Stage;
  stagePointsVersion: number;
  createdAt: string;
}

// Derivação: a Reconsideração reabre uma Decisão finalizada para revisá-la; o Desdobramento estabelece um
// problema novo a partir dela.
export type DerivationKind = "reconsideration" | "spinoff";

// Processo como a lista o traz: com a Derivação de que veio, se veio de uma.
export interface ListedProcess extends Process {
  derivation: { kind: DerivationKind; originProcessId: string } | null;
}

// O que mudou em relação ao conjunto confirmado da origem: como estava (null no acrescentado) e como
// está (null no retirado).
export interface OriginChange {
  kind: "answer" | "constraint" | "preference" | "choice" | "plan_element";
  subject: string;
  before: string | null;
  after: string | null;
}

// A Decisão em poucas linhas: o problema, a Escolha, os descartes e o plano.
export interface DecisionSummary {
  problemStatement: string;
  chosenOption: string;
  discards: { option: string; reason: string }[];
  executionPlan: { key: string; name: string; text: string }[];
}

// A origem de um Processo derivado: numa Reconsideração, o que mudou desde ela; num Desdobramento, a
// Decisão dela, só como contexto (nunca é resposta, Escolha nem plano do Desdobramento).
export type Derivation =
  | { kind: "reconsideration"; originProcessId: string; originFinalizedAt: string; changes: OriginChange[] }
  | { kind: "spinoff"; originProcessId: string; originFinalizedAt: string; originDecision: DecisionSummary };

export interface ProcessWithConversation extends Process {
  conversation: { id: string };
}

// Consumo como a CLI informou; null quando ela não informou, nunca zero.
export interface Usage {
  inputTokens: number | null;
  outputTokens: number | null;
  cacheCreationInputTokens: number | null;
  cacheReadInputTokens: number | null;
  costUsd: number | null;
}

export type AttemptStatus = "running" | "completed" | "failed" | "timed_out" | "canceled" | "interrupted";

export type FailureReason =
  | "executor_unavailable"
  | "executor_error"
  | "cli_unavailable"
  | "cli_rate_limited"
  | "cli_unauthenticated"
  | "cli_error"
  | "invalid_output";

// CLIs que o executor chama. Gemini roda pelo `agy`.
export const clis = ["claude", "codex", "grok", "agy"] as const;
export type Cli = (typeof clis)[number];

export interface Attempt {
  id: string;
  number: number;
  status: AttemptStatus;
  cli: Cli;
  model: string;
  usage: Usage | null;
  failureReason: FailureReason | null;
  message: string | null;
  startedAt: string;
  finishedAt: string | null;
}

export interface Proposal {
  id: string;
  statement: string;
  ambiguities: string[];
  missingInformation: string[];
  arrivedAfterConfirmation: boolean;
}

export interface Refinement {
  id: string;
  status: AttemptStatus;
  proposal: Proposal | null;
  attempts: Attempt[];
}

export type StatementOrigin = "proposal" | "corrected" | "written";

export interface ProblemStatement {
  statement: string;
  origin: StatementOrigin;
  proposalId: string | null;
  confirmedAt: string;
}

// Item fixo que a Etapa precisa cobrir; a lista é da aplicação, não da IA.
export interface StagePoint {
  key: string;
  name: string;
  description: string;
}

// Restrição (inegociável) ou Preferência (negociável), registrada na Etapa R. Uma retirada deixa de
// valer e continua no histórico.
export type ItemKind = "constraint" | "preference";

export interface StatedItem {
  id: string;
  statement: string;
  scope: string | null;
  unit: string | null;
  registeredAt: string;
  withdrawnAt: string | null;
}

export interface ItemStatement {
  statement: string;
  scope: string | null;
  unit: string | null;
}

export type AnswerType = "single_choice" | "multiple_choice" | "free_text";

// Índices das alternativas escolhidas ou texto livre, conforme a Pergunta.
export type AnswerValue = { selectedChoices: number[] } | { text: string };

export interface AnswerVersion {
  id: string;
  number: number;
  selectedChoices: number[] | null;
  text: string | null;
  createdAt: string;
  // Confirmada em conjunto com o Bloco pela Confirmação da síntese; até lá, provisória.
  confirmed: boolean;
}

// A Versão que vale e as superadas, da mais recente para a mais antiga.
export interface Answer {
  current: AnswerVersion;
  previous: AnswerVersion[];
}

export interface AnswerDraft {
  basedOnVersionId: string | null;
  selectedChoices: number[] | null;
  text: string | null;
  updatedAt: string;
}

export interface Question {
  id: string;
  // A pergunta como é feita ao usuário; `subject` diz do que ela trata.
  wording: string;
  subject: string;
  contextRelation: string;
  rationale: string | null;
  stagePoints: { key: string; name: string }[];
  // A Pergunta original, quando esta é uma reformulação dela.
  reformulates: { questionId: string; blockNumber: number; number: number; wording: string } | null;
  answerType: AnswerType;
  choices: string[];
  answer: Answer | null;
  draft: AnswerDraft | null;
  // O usuário registrou que não sabe a informação.
  unknown: boolean;
}

export type SynthesisOrigin = "proposal" | "corrected";

// Proposta de síntese da IA: sugestão até o usuário confirmá-la ou corrigi-la.
export interface SynthesisProposal {
  id: string;
  synthesis: string;
  coverage: { stagePoint: { key: string; name: string }; covered: boolean; reason: string }[];
  ambiguousAnswers: { questionId: string; reason: string }[];
  // Uma resposta do Bloco mudou depois da proposta: ela não pode mais ser confirmada.
  outdated: boolean;
}

export interface SynthesisRequest {
  id: string;
  status: AttemptStatus;
  proposal: SynthesisProposal | null;
  attempts: Attempt[];
}

// `synthesis` é o texto confirmado; as correções feitas ao reconfirmá-la vêm na ordem, e a última vale.
export interface ConfirmedSynthesis {
  synthesis: string;
  origin: SynthesisOrigin;
  proposalId: string;
  confirmedAt: string;
  coveredStagePoints: { key: string; name: string }[];
  corrections: { synthesis: string; correctedAt: string }[];
}

export const synthesisInForce = ({ synthesis, corrections }: ConfirmedSynthesis): string =>
  corrections.at(-1)?.synthesis ?? synthesis;

export interface Block {
  id: string;
  number: number;
  stage: Stage;
  // Bloco de Respostas herdadas da origem, num Desdobramento: provisórias até a Confirmação da síntese.
  inherited: boolean;
  createdAt: string;
  questions: Question[];
  synthesis: ConfirmedSynthesis | null;
  synthesisRequests: SynthesisRequest[];
}

// `absent`: o usuário registrou que não há o que o Ponto pede (prazo, sistemas); conta como cobertura.
// `chosen`: o Ponto da Escolha, coberto enquanto a Escolha em vigor se sustenta. `planned`: um Ponto de E,
// coberto pelo elemento do Plano de execução.
export type StagePointStatus = "open" | "covered" | "inapplicable" | "absent" | "chosen" | "planned";

export interface StagePointState extends StagePoint {
  // Como se registra a ausência, nos Pontos que a admitem; null nos outros.
  absence: string | null;
  status: StagePointStatus;
  blockId: string | null;
  justification: string | null;
  recordedAt: string | null;
  // Só a Escolha cobre o Ponto: nenhum Bloco pergunta sobre ele e ele não se declara inaplicável.
  coveredByChoice?: true;
  // Só o elemento do Plano de execução cobre o Ponto: Blocos perguntam sobre ele, mas a síntese não o
  // cobre, e ele não se declara inaplicável.
  coveredByPlan?: true;
}

// Confirmação que depende de respostas: a síntese de um Bloco ou a de uma Etapa.
export type ConfirmationRef = { kind: "block_synthesis"; blockId: string } | { kind: "stage"; stage: Stage };

export type DependentConfirmation =
  | { kind: "block_synthesis"; blockId: string; blockNumber: number; stage: Stage }
  | { kind: "stage"; stage: Stage };

// Avaliação de impacto, bruta: se uma mudança afeta a Confirmação que dependia do que mudou (a
// Versão nova de uma resposta, com a anterior, ou uma Revisão de Restrição). `needsDecision`:
// `insufficient` ou confiança baixa; quem decide é o usuário.
export interface ImpactAssessment {
  id: string;
  answerVersionId: string | null;
  previousAnswerVersionId: string | null;
  constraintRevisionId: string | null;
  confirmation: DependentConfirmation;
  status: "completed" | "failed";
  assessor: AssessorId;
  requestedModel: string;
  assessorModel: string | null;
  rubricRevision: string;
  choice: AssessmentChoice | null;
  confidence: number | null;
  probabilities: Record<AssessmentChoice, number> | null;
  needsDecision: boolean;
  failureReason: AssessorFailureReason | null;
  message: string | null;
  createdAt: string;
}

export type PendencyReason = "unknown_information" | "reassessment" | "conflict";

// Resposta confirmada num par de conflito, como o usuário a vê. `superseded`: a Pergunta já tem uma
// Versão mais nova.
export interface ConflictingAnswer {
  answerVersionId: string;
  versionNumber: number;
  question: { id: string; wording: string; stage: Stage; blockNumber: number; number: number };
  answer: string;
  superseded: boolean;
}

// Julgamento do avaliador sobre um par de respostas. `needsDecision`: `insufficient` ou confiança baixa.
export interface ConflictVerdict {
  pairId: string;
  choice: AssessmentChoice;
  probabilities: Record<AssessmentChoice, number>;
  confidence: number;
  needsDecision: boolean;
}

// Uma chamada ao avaliador com os pares de uma verificação de conflito.
export interface ConflictAssessment {
  id: string;
  checkId: string;
  status: "completed" | "failed";
  assessor: AssessorId;
  requestedModel: string;
  assessorModel: string | null;
  rubricRevision: string;
  analyzedConstraintIds: string[];
  analyzedPreferenceIds: string[];
  verdicts: ConflictVerdict[];
  failureReason: AssessorFailureReason | null;
  message: string | null;
  createdAt: string;
}

export type ConflictPairStatus =
  | "not_assessed"
  | "assessment_failed"
  | "awaiting_decision"
  | "no_conflict"
  | "dismissed"
  | "pendency_open"
  | "pendency_resolved"
  | "superseded";

// O par ainda espera o avaliador ou a decisão do usuário.
export const undecidedConflictStatuses: ConflictPairStatus[] = ["not_assessed", "assessment_failed", "awaiting_decision"];

export interface ConflictPair {
  id: string;
  position: number;
  answer: ConflictingAnswer;
  other: ConflictingAnswer;
  status: ConflictPairStatus;
  verdict: ConflictVerdict | null;
  pendencyId: string | null;
}

// Respostas recém-confirmadas, em pares entre si e com as já confirmadas, e as Avaliações.
export interface ConflictCheck {
  id: string;
  createdAt: string;
  status: "not_assessed" | "assessment_failed" | "awaiting_decision" | "decided";
  pairs: ConflictPair[];
  assessments: ConflictAssessment[];
}

// A pergunta com que a IA orienta a resolução de uma Pendência de conflito.
export interface ResolutionQuestion {
  id: string;
  status: AttemptStatus;
  question: string | null;
  attempts: Attempt[];
}

// Revisão de Restrição: a Restrição retirada, a que a substitui (se houver) e a nota do usuário.
export interface ConstraintRevision {
  id: string;
  constraint: StatedItem;
  replacement: { kind: ItemKind; item: StatedItem } | null;
  note: string | null;
  conflictPendencyId: string | null;
  revisedAt: string;
}

// Pendência numa Pergunta: de informação desconhecida, até uma resposta resolvê-la; de reavaliação,
// até o usuário reconfirmar a Confirmação afetada ou corrigir a resposta; de conflito, até o usuário
// corrigir uma das respostas, rever uma Restrição ou esclarecer. A de reavaliação de uma Revisão de
// Restrição não tem Pergunta: fica na Confirmação da Etapa.
export interface Pendency {
  id: string;
  reason: PendencyReason;
  question: { id: string; wording: string; stage: Stage; blockNumber: number; number: number } | null;
  stagePoints: { key: string; name: string }[];
  openedAt: string;
  resolvedAt: string | null;
  resolvedByAnswerVersionId: string | null;
  resolution: "answered" | "reconfirmed" | "corrected" | "clarified" | "constraint_revised" | null;
  reassessment: {
    answerVersionId: string | null;
    previousAnswerVersionId: string | null;
    constraintRevisionId: string | null;
    confirmation: DependentConfirmation;
    openedBy: "assessor" | "user";
    impactAssessment: ImpactAssessment;
  } | null;
  conflict: {
    checkId: string;
    pairId: string;
    answers: [ConflictingAnswer, ConflictingAnswer];
    openedBy: "assessor" | "user";
    conflictAssessment: ConflictAssessment;
    resolutionQuestion: ResolutionQuestion | null;
    clarification: string | null;
    constraintRevision: ConstraintRevision | null;
  } | null;
}

export type ReassessmentStatus = "not_assessed" | "assessment_failed" | "awaiting_decision" | "pendency_open";

// Uma Confirmação dependia de uma Versão que já não vale: fica em revisão até passar a sustentar a nova.
export interface Reassessment {
  confirmation: DependentConfirmation;
  question: { id: string; wording: string; stage: Stage; blockNumber: number; number: number };
  previousVersion: { id: string; number: number; answer: string };
  newVersion: { id: string; number: number; answer: string };
  status: ReassessmentStatus;
  impactAssessments: ImpactAssessment[];
  pendencyId: string | null;
}

// Uma Confirmação de Etapa sustentava uma Restrição que foi revista: fica em revisão até passar a
// sustentar a revisão.
export interface ConstraintReassessment {
  confirmation: { kind: "stage"; stage: Stage };
  revision: ConstraintRevision;
  status: ReassessmentStatus;
  impactAssessments: ImpactAssessment[];
  pendencyId: string | null;
}

// Opção: caminho concreto para o problema, registrado na Etapa O. A da IA é sugestão até você aceitá-la
// (como veio ou editada) ou descartá-la; a sua já nasce aceita. Aceita, não se edita; descartada, fica
// no histórico.
export type OptionStatus = "suggested" | "accepted" | "discarded";

// Viável, inviável (viola uma Restrição em vigor) ou ainda sem decisão do avaliador ou sua.
export type OptionViability = "viable" | "inviable" | "undecided";

export interface OptionViolation {
  constraintId: string;
  statement: string;
  decidedBy: "assessor" | "user";
}

export interface Option {
  id: string;
  statement: string;
  description: string | null;
  stagePoints: { key: string; name: string }[];
  origin: "ai" | "user";
  // A sugestão como a IA a fez; null nas suas.
  suggestion: { statement: string; description: string | null } | null;
  status: OptionStatus;
  createdAt: string;
  acceptedAt: string | null;
  discardedAt: string | null;
  // Só nas aceitas.
  viability: OptionViability | null;
  violations: OptionViolation[];
}

// Proposta de Opções pedida à IA; `optionIds`, as Opções que ela sugeriu.
export interface OptionProposal {
  id: string;
  status: AttemptStatus;
  optionIds: string[];
  attempts: Attempt[];
}

// O julgamento do avaliador sobre um par Opção × Restrição: `yes`, a Opção viola a Restrição.
export interface OptionVerdict {
  pairId: string;
  choice: AssessmentChoice;
  probabilities: Record<AssessmentChoice, number>;
  confidence: number;
  needsDecision: boolean;
}

export interface OptionAssessment {
  id: string;
  checkId: string;
  status: "completed" | "failed";
  assessor: AssessorId;
  requestedModel: string;
  assessorModel: string | null;
  rubricRevision: string;
  verdicts: OptionVerdict[];
  failureReason: AssessorFailureReason | null;
  message: string | null;
  createdAt: string;
}

export type OptionPairStatus = "not_assessed" | "assessment_failed" | "awaiting_decision" | "complies" | "violates" | "superseded";

export const undecidedOptionStatuses: OptionPairStatus[] = ["not_assessed", "assessment_failed", "awaiting_decision"];

export interface OptionConstraintPair {
  id: string;
  position: number;
  option: { id: string; statement: string };
  constraint: { id: string; statement: string };
  status: OptionPairStatus;
  decidedBy: "assessor" | "user" | null;
  verdict: OptionVerdict | null;
}

// Verificação de viabilidade: pares de Opções aceitas e Restrições em vigor, e as Avaliações
// sobre eles; a última é a que vale.
export interface OptionCheck {
  id: string;
  createdAt: string;
  status: "not_assessed" | "assessment_failed" | "awaiting_decision" | "decided";
  pairs: OptionConstraintPair[];
  assessments: OptionAssessment[];
}

// O que a matriz qualitativa diz de uma Opção, em texto: sem nota nem peso.
export interface ComparisonCells {
  gains: string;
  losses: string;
  effort: string;
  scalability: string;
  maintenance: string;
  reversibility: string;
}

// Linha da matriz que você gravou, do zero ou a partir da que uma Recomendação sugeriu.
export interface OptionComparison extends ComparisonCells {
  id: string;
  recommendationId: string | null;
  recordedAt: string;
}

// Uma linha por Opção aceita: o atendimento às Restrições vem dos pares Opção × Restrição; as outras
// células, da linha que vale (as anteriores ficam no histórico).
export interface ComparisonMatrixRow {
  option: { id: string; statement: string; description: string | null };
  viability: OptionViability;
  violations: OptionViolation[];
  comparison: OptionComparison | null;
  history: OptionComparison[];
}

type NamedOption = { id: string; statement: string };

// Recomendação da IA a favor de uma Opção viável, com a linha que ela sugere para cada viável. É
// sugestão: nunca vira Escolha sem ato seu.
export interface Recommendation {
  id: string;
  status: AttemptStatus;
  attempts: Attempt[];
  recommendation: { option: NamedOption; rationale: string; comparisons: (ComparisonCells & { option: NamedOption })[] } | null;
}

// Escolha: a Opção que você selecionou, com o motivo de cada descarte. A última vale; trocar cria outra.
export interface ChosenOption {
  id: string;
  option: NamedOption;
  discards: { option: NamedOption; reason: string }[];
  chosenAt: string;
  supersededAt: string | null;
}

// Avaliação de compatibilidade: o julgamento do avaliador, bruto, sobre se um elemento do plano é compatível
// com a Escolha que valia quando foi pedida. `needsDecision`: incompatível ou incerto; você decide.
export interface PlanAssessment {
  id: string;
  elementId: string;
  chosenOptionId: string;
  status: "completed" | "failed";
  assessor: AssessorId;
  requestedModel: string;
  assessorModel: string | null;
  rubricRevision: string;
  choice: AssessmentChoice | null;
  confidence: number | null;
  probabilities: Record<AssessmentChoice, number> | null;
  needsDecision: boolean;
  failureReason: AssessorFailureReason | null;
  message: string | null;
  createdAt: string;
}

// `outdated`: as Avaliações do elemento são de uma Escolha anterior; `kept`: você manteve o elemento.
export type PlanCompatibilityStatus =
  | "not_recorded"
  | "not_assessed"
  | "outdated"
  | "assessment_failed"
  | "awaiting_decision"
  | "compatible"
  | "kept";

export interface PlanElementText {
  id: string;
  text: string;
  recordedAt: string;
}

// Elemento do Plano de execução (primeiro passo, critério de sucesso, plano B), com o Ponto de E que
// ele cobre, os textos anteriores e a compatibilidade com a Escolha em vigor.
export interface ExecutionPlanElement {
  key: string;
  name: string;
  description: string;
  current: PlanElementText | null;
  history: PlanElementText[];
  compatibility: {
    status: PlanCompatibilityStatus;
    assessment: PlanAssessment | null;
    decision: { justification: string | null; decidedAt: string } | null;
  };
}

// Resumo do entendimento atual do Processo, montado sem chamar a IA.
export interface Understanding {
  originalDescription: string;
  problemStatement: string | null;
  currentStage: Stage;
  stagePoints: { key: string; name: string; status: StagePointStatus; justification: string | null; absence: string | null }[];
  // As Restrições e Preferências em vigor.
  constraints: ItemStatement[];
  preferences: ItemStatement[];
  blocks: {
    number: number;
    inherited: boolean;
    synthesis: string | null;
    answers: { questionId: string; wording: string; answer: string | null; confirmed: boolean; unknown: boolean }[];
  }[];
  openPendencies: { reason: PendencyReason; wording: string }[];
  // As Opções aceitas, com a viabilidade.
  options: Pick<Option, "statement" | "viability" | "violations">[];
  // A Escolha em vigor, com o motivo de cada descarte e se a Opção escolhida ainda é viável.
  chosenOption: { statement: string; viable: boolean; discards: { statement: string; reason: string }[] } | null;
  // O Plano de execução: o texto que vale de cada elemento e a compatibilidade com a Escolha.
  executionPlan: { key: string; name: string; text: string | null; compatibility: PlanCompatibilityStatus }[];
}

export type AssessmentChoice = "yes" | "no" | "insufficient";

// Quem avalia: um deles é o ativo, e cada Avaliação guarda qual a fez.
export type AssessorId = "jev" | "clef" | "decisions";

export type AssessorFailureReason =
  | "assessor_not_configured"
  | "assessor_unavailable"
  | "assessor_unauthenticated"
  | "assessor_rate_limited"
  | "assessor_error"
  | "invalid_output";

// Avaliação sobre um Ponto coberto, bruta, ao lado da sugestão da IA. `disagreesWithCoverage`:
// o avaliador não confirma a cobertura que você deu ao Ponto. `disagreesWithAi`: o avaliador e a IA divergem.
export interface Assessment {
  type: "stage_point_coverage";
  stagePoint: { key: string; name: string };
  choice: AssessmentChoice;
  probabilities: Record<AssessmentChoice, number>;
  confidence: number;
  aiSuggestion: { covered: boolean; reason: string } | null;
  disagreesWithCoverage: boolean;
  disagreesWithAi: boolean;
}

// Uma chamada ao avaliador sobre os Pontos de uma Etapa; `outdated` quando as respostas confirmadas, as
// Restrições e Preferências em vigor ou os Pontos cobertos mudaram depois dela.
export interface StageAssessment {
  id: string;
  stage: Stage;
  status: "completed" | "failed";
  assessor: AssessorId;
  requestedModel: string;
  assessorModel: string | null;
  rubricRevision: string;
  analyzedAnswerVersionIds: string[];
  assessments: Assessment[];
  failureReason: AssessorFailureReason | null;
  message: string | null;
  createdAt: string;
  outdated: boolean;
}

export interface StageConfirmation {
  stage: Stage;
  stageAssessmentId: string | null;
  withoutAssessment: boolean;
  justification: string | null;
  confirmedAt: string;
}

export interface BlockRequest {
  id: string;
  stage: Stage;
  status: AttemptStatus;
  blockId: string | null;
  attempts: Attempt[];
}

export interface ProcessDetail extends ProcessWithConversation {
  problemStatement: ProblemStatement | null;
  refinement: Refinement | null;
  // Pontos da Etapa atual, cada um aberto, coberto, inaplicável ou com a ausência registrada.
  stagePoints: StagePointState[];
  // Pontos da Etapa atual ainda abertos.
  openStagePoints: StagePoint[];
  blockRequests: BlockRequest[];
  blocks: Block[];
  pendencies: Pendency[];
  // Confirmações em revisão porque uma resposta de que dependiam mudou, e as Avaliações de impacto.
  reassessments: Reassessment[];
  // Confirmações de Etapa em revisão porque uma Restrição que sustentavam foi revista.
  constraintReassessments: ConstraintReassessment[];
  // As Revisões de Restrição, na ordem: o histórico de cada Restrição revista.
  constraintRevisions: ConstraintRevision[];
  impactAssessments: ImpactAssessment[];
  // Verificações de conflito entre respostas confirmadas, com os pares e as Avaliações.
  conflictChecks: ConflictCheck[];
  // Avaliações de cada Etapa já aberta, na ordem em que foram pedidas.
  stageAssessments: StageAssessment[];
  stageConfirmations: StageConfirmation[];
  // Restrições e Preferências registradas, inclusive as retiradas, na ordem do registro.
  constraints: StatedItem[];
  preferences: StatedItem[];
  // As Opções da Etapa O, inclusive as descartadas, as propostas pedidas à IA e as verificações de
  // viabilidade de cada Opção aceita contra cada Restrição em vigor.
  options: Option[];
  optionProposals: OptionProposal[];
  optionChecks: OptionCheck[];
  // Na Etapa B: a matriz qualitativa, as Recomendações da IA e as Escolhas (a última vale).
  comparisonMatrix: ComparisonMatrixRow[];
  recommendations: Recommendation[];
  chosenOptions: ChosenOption[];
  // Na Etapa E: cada elemento do plano, com a compatibilidade com a Escolha em vigor.
  executionPlan: ExecutionPlanElement[];
  // A Etapa E foi confirmada: o Processo espera a Revisão final.
  readyForFinalReview: boolean;
  // Quando a Finalização congelou o Processo; null enquanto ele está aberto.
  finalizedAt: string | null;
  // A origem, num Processo derivado: o que mudou desde ela ou, num Desdobramento, a Decisão dela; null nos demais.
  derivation: Derivation | null;
}

// Relatório do Processo: o conteúdo estruturado que a Revisão final apresenta e a Finalização congela.
// Começa pelo resumo da Decisão, segue com o registro por Etapa e termina no histórico.
export interface Report {
  // `finalizedAt`: null na Revisão final; a data da Finalização no relatório congelado. `origin`: a
  // Derivação de que o Processo veio; null num Processo não derivado.
  identification: { processId: string; createdAt: string; finalizedAt: string | null; origin: ReportOrigin | null };
  decisionSummary: DecisionSummary;
  problem: { originalDescription: string; statement: string; statementOrigin: StatementOrigin };
  constraints: ItemStatement[];
  preferences: ItemStatement[];
  stages: ReportStage[];
  options: {
    statement: string;
    description: string | null;
    origin: "ai" | "user";
    status: "accepted" | "discarded";
    viability: OptionViability | null;
    violations: string[];
  }[];
  assumptionsAndClarifications: ReportAssumption[];
  comparison: { option: string; viability: OptionViability; violations: string[]; cells: ComparisonCells | null }[];
  // Recomendações da IA, identificadas como tal.
  recommendations: { option: string; rationale: string }[];
  choice: { option: string; description: string | null; comparison: ComparisonCells | null };
  discardedOptions: { option: string; by: "choice" | "constraint" | "options_stage"; reason: string | null }[];
  executionPlan: { key: string; name: string; text: string; compatibility: PlanCompatibilityStatus; justification: string | null }[];
  history: ReportHistoryEntry[];
}

// Numa Reconsideração, o que mudou desde a origem; num Desdobramento, a Decisão da origem, só como contexto.
export type ReportOrigin =
  | { kind: "reconsideration"; processId: string; finalizedAt: string; changes: OriginChange[] }
  | { kind: "spinoff"; processId: string; finalizedAt: string; decision: DecisionSummary };

export interface ReportStage {
  stage: Stage;
  stagePoints: { key: string; name: string; status: StagePointStatus; justification: string | null; absence: string | null }[];
  confirmation: { confirmedAt: string; withoutAssessment: boolean; justification: string | null } | null;
  blocks: {
    number: number;
    // Bloco de Respostas herdadas. Ausente nos relatórios congelados antes do Desdobramento.
    inherited?: boolean;
    synthesis: string | null;
    questions: {
      number: number;
      wording: string;
      subject: string;
      answerType: AnswerType;
      choices: string[];
      reformulates: string | null;
      answer: string | null;
      status: "confirmed" | "provisional" | "unknown" | "unanswered";
    }[];
  }[];
}

export interface ReportAssumption {
  kind: "inapplicable" | "absence" | "clarification" | "confirmed_against_assessment" | "confirmed_without_assessment" | "plan_element_kept";
  stage: Stage;
  subject: string;
  text: string | null;
  // O avaliador contra o qual, ou sem o qual, se decidiu. Ausente nos relatórios congelados quando só havia o Jev.
  assessor?: AssessorId;
}

export interface ReportHistoryEntry {
  kind: "answer" | "synthesis" | "constraint" | "preference" | "option" | "comparison" | "choice" | "plan_element";
  subject: string;
  text: string;
  recordedAt: string;
  status: "valid" | "superseded";
}

// O que ainda impede a Finalização.
export type FinalizationBlocker =
  | { reason: "blocking_pendencies"; pendencyIds: string[] }
  | {
      reason:
        | "undecided_reassessments"
        | "undecided_conflicts"
        | "undecided_options"
        | "choice_required"
        | "chosen_option_not_viable"
        | "discard_reasons_required"
        | "execution_plan_incomplete"
        | "undecided_plan_compatibility"
        | "ai_request_in_progress";
    };

// A Revisão final: o relatório como ficaria congelado agora, o que impede a Finalização e a impressão
// digital que a Finalização traz, para recusar se algo mudar no meio.
export interface FinalReview {
  report: Report;
  blockers: FinalizationBlocker[];
  fingerprint: string;
}

export interface Finalization {
  finalizedAt: string;
  report: Report;
}

// Configurações não sensíveis; segredos ficam no ambiente do backend e nunca chegam aqui.
export interface Settings {
  // CLI usada nas novas solicitações à IA; uma nova tentativa pode usar outra, por escolha do usuário.
  cli: Cli;
  // Modelo de cada CLI; null enquanto não foi escolhido, e a CLI não pode ser usada.
  models: Record<Cli, string | null>;
}

// Desfecho de um teste de conexão com a CLI, pelo executor.
export interface ConnectionTest extends Pick<Attempt, "cli" | "model" | "failureReason" | "message" | "usage"> {
  status: Exclude<AttemptStatus, "running">;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | undefined,
  ) {
    super(`A API respondeu ${status}${code ? ` (${code})` : ""}.`);
  }
}

// O erro de uma resposta da API, com o código que o corpo traz, se traz.
function apiErrorOf(response: Response, body: unknown): ApiError {
  const code =
    typeof body === "object" && body !== null && "error" in body && typeof body.error === "string"
      ? body.error
      : undefined;
  return new ApiError(response.status, code);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: init?.body ? { "content-type": "application/json", ...init.headers } : init?.headers,
  });
  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) throw apiErrorOf(response, body);
  return body as T;
}

export async function createProcess(description: string): Promise<ProcessWithConversation> {
  const { process } = await request<{ process: ProcessWithConversation }>("/processes", {
    method: "POST",
    body: JSON.stringify({ description }),
  });
  return process;
}

export async function listProcesses(): Promise<ListedProcess[]> {
  const { processes } = await request<{ processes: ListedProcess[] }>("/processes");
  return processes;
}

export async function getProcess(id: string): Promise<ProcessDetail> {
  const { process } = await request<{ process: ProcessDetail }>(`/processes/${encodeURIComponent(id)}`);
  return process;
}

const statementPath = (processId: string) => `/processes/${encodeURIComponent(processId)}/problem-statement`;

export async function requestRefinement(processId: string): Promise<Refinement> {
  const { refinement } = await request<{ refinement: Refinement }>(`${statementPath(processId)}/refinement`, {
    method: "POST",
  });
  return refinement;
}

// Nova tentativa da mesma solicitação, com a CLI que o usuário escolheu.
export async function newRefinementAttempt(processId: string, cli: Cli): Promise<Refinement> {
  const { refinement } = await request<{ refinement: Refinement }>(`${statementPath(processId)}/refinement/attempts`, {
    method: "POST",
    body: JSON.stringify({ cli }),
  });
  return refinement;
}

export async function confirmProblemStatement(
  processId: string,
  statement: string,
  proposalId: string | null,
): Promise<ProblemStatement> {
  const { problemStatement } = await request<{ problemStatement: ProblemStatement }>(
    `${statementPath(processId)}/confirmation`,
    { method: "POST", body: JSON.stringify({ statement, proposalId }) },
  );
  return problemStatement;
}

const processPath = (processId: string) => `/processes/${encodeURIComponent(processId)}`;

export async function requestBlock(processId: string): Promise<BlockRequest> {
  const { blockRequest } = await request<{ blockRequest: BlockRequest }>(`${processPath(processId)}/block-requests`, {
    method: "POST",
  });
  return blockRequest;
}

export async function newBlockAttempt(processId: string, blockRequestId: string, cli: Cli): Promise<BlockRequest> {
  const { blockRequest } = await request<{ blockRequest: BlockRequest }>(
    `${processPath(processId)}/block-requests/${encodeURIComponent(blockRequestId)}/attempts`,
    { method: "POST", body: JSON.stringify({ cli }) },
  );
  return blockRequest;
}

const answerPath = (processId: string, questionId: string) =>
  `${processPath(processId)}/questions/${encodeURIComponent(questionId)}/answer`;

// Nova Versão da resposta, a partir da Versão que o usuário viu (null na primeira resposta).
export async function recordAnswer(
  processId: string,
  questionId: string,
  value: AnswerValue,
  basedOnVersionId: string | null,
): Promise<AnswerVersion> {
  const { answerVersion } = await request<{ answerVersion: AnswerVersion }>(
    `${answerPath(processId, questionId)}/versions`,
    {
      method: "POST",
      body: JSON.stringify({ ...value, basedOnVersionId }),
    },
  );
  return answerVersion;
}

// `keepalive` deixa o envio terminar mesmo que a página esteja sendo fechada.
export async function saveDraft(
  processId: string,
  questionId: string,
  value: AnswerValue,
  basedOnVersionId: string | null,
  { keepalive = false }: { keepalive?: boolean } = {},
): Promise<AnswerDraft> {
  const { draft } = await request<{ draft: AnswerDraft }>(`${answerPath(processId, questionId)}/draft`, {
    method: "PUT",
    body: JSON.stringify({ ...value, basedOnVersionId }),
    keepalive,
  });
  return draft;
}

export async function discardDraft(processId: string, questionId: string): Promise<void> {
  await request<void>(`${answerPath(processId, questionId)}/draft`, { method: "DELETE" });
}

// Registra que o usuário não sabe a informação que a Pergunta pede (Pendência de informação desconhecida).
export async function markUnknown(processId: string, questionId: string): Promise<Pendency> {
  const { pendency } = await request<{ pendency: Pendency }>(
    `${processPath(processId)}/questions/${encodeURIComponent(questionId)}/unknown-information`,
    { method: "POST" },
  );
  return pendency;
}

const blockPath = (processId: string, blockId: string) => `${processPath(processId)}/blocks/${encodeURIComponent(blockId)}`;

export async function requestSynthesis(processId: string, blockId: string): Promise<SynthesisRequest> {
  const { synthesisRequest } = await request<{ synthesisRequest: SynthesisRequest }>(
    `${blockPath(processId, blockId)}/synthesis-requests`,
    { method: "POST" },
  );
  return synthesisRequest;
}

export async function newSynthesisAttempt(
  processId: string,
  blockId: string,
  requestId: string,
  cli: Cli,
): Promise<SynthesisRequest> {
  const { synthesisRequest } = await request<{ synthesisRequest: SynthesisRequest }>(
    `${blockPath(processId, blockId)}/synthesis-requests/${encodeURIComponent(requestId)}/attempts`,
    { method: "POST", body: JSON.stringify({ cli }) },
  );
  return synthesisRequest;
}

// Confirmação da síntese de bloco: o texto (como veio ou corrigido) e os Pontos que o usuário dá por cobertos.
export async function confirmSynthesis(
  processId: string,
  blockId: string,
  confirmation: { proposalId: string; synthesis: string; coveredStagePoints: string[] },
): Promise<ConfirmedSynthesis> {
  const { synthesis } = await request<{ synthesis: ConfirmedSynthesis }>(`${blockPath(processId, blockId)}/synthesis/confirmation`, {
    method: "POST",
    body: JSON.stringify(confirmation),
  });
  return synthesis;
}

export async function declareInapplicable(processId: string, key: string, justification: string): Promise<StagePointState> {
  const { stagePoint } = await request<{ stagePoint: StagePointState }>(
    `${processPath(processId)}/stage-points/${encodeURIComponent(key)}/inapplicability`,
    { method: "POST", body: JSON.stringify({ justification }) },
  );
  return stagePoint;
}

export async function recordAbsence(processId: string, key: string): Promise<StagePointState> {
  const { stagePoint } = await request<{ stagePoint: StagePointState }>(
    `${processPath(processId)}/stage-points/${encodeURIComponent(key)}/absence`,
    { method: "POST" },
  );
  return stagePoint;
}

const itemPaths: Record<ItemKind, string> = { constraint: "constraints", preference: "preferences" };

export async function registerItem(processId: string, kind: ItemKind, item: ItemStatement): Promise<StatedItem> {
  const body = await request<Record<ItemKind, StatedItem>>(`${processPath(processId)}/${itemPaths[kind]}`, {
    method: "POST",
    body: JSON.stringify(item),
  });
  return body[kind];
}

export async function withdrawItem(processId: string, kind: ItemKind, itemId: string): Promise<StatedItem> {
  const body = await request<Record<ItemKind, StatedItem>>(
    `${processPath(processId)}/${itemPaths[kind]}/${itemId}/withdrawal`,
    { method: "POST" },
  );
  return body[kind];
}

export async function requestStageAssessment(processId: string, stage: Stage): Promise<StageAssessment> {
  const { stageAssessment } = await request<{ stageAssessment: StageAssessment }>(
    `${processPath(processId)}/stages/${stage}/assessments`,
    { method: "POST" },
  );
  return stageAssessment;
}

export async function confirmStage(
  processId: string,
  stage: Stage,
  confirmation: { stageAssessmentId: string | null; justification: string | null },
): Promise<StageConfirmation> {
  const { stageConfirmation } = await request<{ stageConfirmation: StageConfirmation }>(
    `${processPath(processId)}/stages/${stage}/confirmation`,
    { method: "POST", body: JSON.stringify(confirmation) },
  );
  return stageConfirmation;
}

const versionPath = (processId: string, versionId: string) =>
  `${processPath(processId)}/answer-versions/${encodeURIComponent(versionId)}`;

// Nova tentativa da Avaliação de impacto, depois de uma falha do avaliador.
export async function retryImpactAssessment(processId: string, versionId: string, confirmation: ConfirmationRef): Promise<ImpactAssessment> {
  const { impactAssessment } = await request<{ impactAssessment: ImpactAssessment }>(`${versionPath(processId, versionId)}/impact-assessments`, {
    method: "POST",
    body: JSON.stringify({ confirmation }),
  });
  return impactAssessment;
}

// A decisão do usuário quando o avaliador não teve certeza ou não respondeu, sobre a Avaliação que ele viu.
export async function decideImpact(
  processId: string,
  versionId: string,
  decision: { confirmation: ConfirmationRef; impactAssessmentId: string; decision: "open_pendency" | "keep_confirmation" },
): Promise<Pendency | null> {
  const { pendency } = await request<{ pendency: Pendency | null }>(`${versionPath(processId, versionId)}/impact-decision`, {
    method: "POST",
    body: JSON.stringify(decision),
  });
  return pendency;
}

const revisionPath = (processId: string, revisionId: string) =>
  `${processPath(processId)}/constraint-revisions/${encodeURIComponent(revisionId)}`;

// Nova tentativa da Avaliação de impacto de uma Revisão de Restrição sobre a Confirmação da Etapa.
export async function retryConstraintImpact(processId: string, revisionId: string, stage: Stage): Promise<ImpactAssessment> {
  const { impactAssessment } = await request<{ impactAssessment: ImpactAssessment }>(`${revisionPath(processId, revisionId)}/impact-assessments`, {
    method: "POST",
    body: JSON.stringify({ confirmation: { kind: "stage", stage } }),
  });
  return impactAssessment;
}

// A decisão do usuário sobre o impacto de uma Revisão de Restrição, sobre a Avaliação que ele viu.
export async function decideConstraintImpact(
  processId: string,
  revisionId: string,
  decision: { stage: Stage; impactAssessmentId: string; decision: "open_pendency" | "keep_confirmation" },
): Promise<Pendency | null> {
  const { pendency } = await request<{ pendency: Pendency | null }>(`${revisionPath(processId, revisionId)}/impact-decision`, {
    method: "POST",
    body: JSON.stringify({
      confirmation: { kind: "stage", stage: decision.stage },
      impactAssessmentId: decision.impactAssessmentId,
      decision: decision.decision,
    }),
  });
  return pendency;
}

// Reconfirma a Confirmação afetada com a mudança; numa síntese de bloco, com o texto corrigido, se houver.
export async function reconfirmPendency(processId: string, pendencyId: string, synthesis: string | null): Promise<Pendency> {
  const { pendency } = await request<{ pendency: Pendency }>(
    `${processPath(processId)}/pendencies/${encodeURIComponent(pendencyId)}/reconfirmation`,
    { method: "POST", body: JSON.stringify({ synthesis }) },
  );
  return pendency;
}

const pendencyPath = (processId: string, pendencyId: string) => `${processPath(processId)}/pendencies/${encodeURIComponent(pendencyId)}`;

const checkPath = (processId: string, checkId: string) => `${processPath(processId)}/conflict-checks/${encodeURIComponent(checkId)}`;

// Nova tentativa da Avaliação de conflito, depois de uma falha do avaliador.
export async function retryConflictAssessment(processId: string, checkId: string): Promise<ConflictCheck> {
  const { conflictCheck } = await request<{ conflictCheck: ConflictCheck }>(`${checkPath(processId, checkId)}/conflict-assessments`, {
    method: "POST",
  });
  return conflictCheck;
}

// A decisão do usuário sobre pares em que o avaliador não teve certeza ou não respondeu, sobre a Avaliação que ele viu.
export async function decideConflict(
  processId: string,
  checkId: string,
  decision: { conflictAssessmentId: string; pairIds: string[]; decision: "open_pendency" | "dismiss" },
): Promise<Pendency[]> {
  const { pendencies } = await request<{ pendencies: Pendency[] }>(`${checkPath(processId, checkId)}/decision`, {
    method: "POST",
    body: JSON.stringify(decision),
  });
  return pendencies;
}

export async function clarifyConflict(processId: string, pendencyId: string, clarification: string): Promise<Pendency> {
  const { pendency } = await request<{ pendency: Pendency }>(`${pendencyPath(processId, pendencyId)}/clarification`, {
    method: "POST",
    body: JSON.stringify({ clarification }),
  });
  return pendency;
}

// O que o usuário pede ao rever uma Restrição: a substituta, se houver, e uma nota.
export interface ConstraintRevisionRequest {
  replacement: (ItemStatement & { kind: ItemKind }) | null;
  note: string | null;
}

// Resolve a Pendência de conflito com uma Revisão de Restrição: retira a Restrição e, se houver,
// registra a que a substitui. Vale em qualquer Etapa a partir de R.
export async function reviseConstraintForConflict(
  processId: string,
  pendencyId: string,
  constraintId: string,
  revision: ConstraintRevisionRequest,
): Promise<Pendency> {
  const { pendency } = await request<{ pendency: Pendency }>(`${pendencyPath(processId, pendencyId)}/constraint-revision`, {
    method: "POST",
    body: JSON.stringify({ constraintId, ...revision }),
  });
  return pendency;
}

// Revisão de Restrição avulsa, sem conflito, numa Etapa depois de R.
export async function reviseConstraint(processId: string, constraintId: string, revision: ConstraintRevisionRequest): Promise<ConstraintRevision> {
  const { constraintRevision } = await request<{ constraintRevision: ConstraintRevision }>(
    `${processPath(processId)}/constraints/${encodeURIComponent(constraintId)}/revision`,
    { method: "POST", body: JSON.stringify(revision) },
  );
  return constraintRevision;
}

// Pede a pergunta de resolução à IA, ou uma nova tentativa dela, com a CLI escolhida.
export async function requestResolutionQuestion(processId: string, pendencyId: string, cli?: Cli): Promise<ResolutionQuestion> {
  const { resolutionQuestion } = await request<{ resolutionQuestion: ResolutionQuestion }>(
    `${pendencyPath(processId, pendencyId)}/resolution-question/attempts`,
    { method: "POST", body: JSON.stringify(cli ? { cli } : {}) },
  );
  return resolutionQuestion;
}

// Pede Opções à IA, enquanto a Etapa O é a atual.
export async function requestOptionProposal(processId: string): Promise<OptionProposal> {
  const { optionProposal } = await request<{ optionProposal: OptionProposal }>(`${processPath(processId)}/option-proposals`, { method: "POST" });
  return optionProposal;
}

// Nova tentativa da proposta de Opções que não trouxe resultado, com a CLI escolhida.
export async function newOptionProposalAttempt(processId: string, proposalId: string, cli: Cli): Promise<OptionProposal> {
  const { optionProposal } = await request<{ optionProposal: OptionProposal }>(
    `${processPath(processId)}/option-proposals/${encodeURIComponent(proposalId)}/attempts`,
    { method: "POST", body: JSON.stringify({ cli }) },
  );
  return optionProposal;
}

const optionPath = (processId: string, optionId: string) => `${processPath(processId)}/options/${encodeURIComponent(optionId)}`;

// Acrescenta uma Opção sua, já aceita.
export async function addOption(processId: string, option: { statement: string; description: string | null }): Promise<Option> {
  const { option: added } = await request<{ option: Option }>(`${processPath(processId)}/options`, {
    method: "POST",
    body: JSON.stringify(option),
  });
  return added;
}

// Aceita uma sugestão da IA, como veio (sem `edited`) ou editada.
export async function acceptOption(
  processId: string,
  optionId: string,
  edited?: { statement: string; description: string | null },
): Promise<Option> {
  const { option } = await request<{ option: Option }>(`${optionPath(processId, optionId)}/acceptance`, {
    method: "POST",
    body: JSON.stringify(edited ?? {}),
  });
  return option;
}

export async function discardOption(processId: string, optionId: string): Promise<Option> {
  const { option } = await request<{ option: Option }>(`${optionPath(processId, optionId)}/discard`, { method: "POST" });
  return option;
}

const optionCheckPath = (processId: string, checkId: string) => `${processPath(processId)}/option-checks/${encodeURIComponent(checkId)}`;

// Forma e avalia os pares de Opções aceitas e Restrições em vigor que ficaram sem verificação.
export async function assessMissingOptionPairs(processId: string): Promise<OptionCheck[]> {
  const { optionChecks } = await request<{ optionChecks: OptionCheck[] }>(`${processPath(processId)}/option-checks`, { method: "POST" });
  return optionChecks;
}

// Nova tentativa da Avaliação de violação, depois de uma falha do avaliador.
export async function retryOptionAssessment(processId: string, checkId: string): Promise<OptionCheck> {
  const { optionCheck } = await request<{ optionCheck: OptionCheck }>(`${optionCheckPath(processId, checkId)}/option-assessments`, {
    method: "POST",
  });
  return optionCheck;
}

// A sua decisão sobre pares em que o avaliador não teve certeza ou não respondeu, sobre a Avaliação que você viu.
export async function decideOptions(
  processId: string,
  checkId: string,
  decision: { optionAssessmentId: string; pairIds: string[]; decision: "violates" | "complies" },
): Promise<OptionCheck> {
  const { optionCheck } = await request<{ optionCheck: OptionCheck }>(`${optionCheckPath(processId, checkId)}/decision`, {
    method: "POST",
    body: JSON.stringify(decision),
  });
  return optionCheck;
}

// Grava a linha da matriz de uma Opção aceita; `recommendationId`, a Recomendação de que ela partiu.
export async function recordComparison(
  processId: string,
  optionId: string,
  comparison: ComparisonCells & { recommendationId: string | null },
): Promise<OptionComparison> {
  const { comparison: recorded } = await request<{ comparison: OptionComparison }>(`${optionPath(processId, optionId)}/comparisons`, {
    method: "POST",
    body: JSON.stringify(comparison),
  });
  return recorded;
}

// Pede a Recomendação à IA, enquanto a Etapa B é a atual.
export async function requestRecommendation(processId: string): Promise<Recommendation> {
  const { recommendation } = await request<{ recommendation: Recommendation }>(`${processPath(processId)}/recommendations`, { method: "POST" });
  return recommendation;
}

// Nova tentativa da Recomendação que não veio, com a CLI escolhida.
export async function newRecommendationAttempt(processId: string, recommendationId: string, cli: Cli): Promise<Recommendation> {
  const { recommendation } = await request<{ recommendation: Recommendation }>(
    `${processPath(processId)}/recommendations/${encodeURIComponent(recommendationId)}/attempts`,
    { method: "POST", body: JSON.stringify({ cli }) },
  );
  return recommendation;
}

// Registra a Escolha (ou troca a que vale), com o motivo de descarte de cada outra Opção viável.
export async function chooseOption(processId: string, choice: { optionId: string; discards: { optionId: string; reason: string }[] }): Promise<ChosenOption> {
  const { chosenOption } = await request<{ chosenOption: ChosenOption }>(`${processPath(processId)}/chosen-options`, {
    method: "POST",
    body: JSON.stringify(choice),
  });
  return chosenOption;
}

// Registra (ou reescreve) um elemento do plano; o avaliador julga a compatibilidade dele com a Escolha.
export async function recordPlanElement(processId: string, element: string, text: string): Promise<ExecutionPlanElement[]> {
  const { executionPlan } = await request<{ executionPlan: ExecutionPlanElement[] }>(
    `${processPath(processId)}/execution-plan/${encodeURIComponent(element)}`,
    { method: "POST", body: JSON.stringify({ text }) },
  );
  return executionPlan;
}

// Pede ao avaliador a Avaliação de cada elemento sem uma que valha sobre a Escolha em vigor.
export async function assessExecutionPlan(processId: string): Promise<ExecutionPlanElement[]> {
  const { executionPlan } = await request<{ executionPlan: ExecutionPlanElement[] }>(`${processPath(processId)}/execution-plan/assessments`, {
    method: "POST",
  });
  return executionPlan;
}

// Mantém o elemento sobre a Avaliação que você viu: com justificativa, se incompatível ou incerta.
export async function keepPlanElement(
  processId: string,
  element: string,
  decision: { planAssessmentId: string; justification: string | null },
): Promise<ExecutionPlanElement[]> {
  const { executionPlan } = await request<{ executionPlan: ExecutionPlanElement[] }>(
    `${processPath(processId)}/execution-plan/${encodeURIComponent(element)}/decision`,
    { method: "POST", body: JSON.stringify(decision) },
  );
  return executionPlan;
}

export async function getUnderstanding(processId: string): Promise<Understanding> {
  const { understanding } = await request<{ understanding: Understanding }>(`${processPath(processId)}/understanding`);
  return understanding;
}

export async function getSettings(): Promise<Settings> {
  const { settings } = await request<{ settings: Settings }>("/settings");
  return settings;
}

export async function saveSettings(settings: Settings): Promise<Settings> {
  const { settings: saved } = await request<{ settings: Settings }>("/settings", {
    method: "PUT",
    body: JSON.stringify(settings),
  });
  return saved;
}

// Modelo que a CLI oferece à conta autenticada: o nome que ela aceita e o de exibição.
export interface CliModel {
  id: string;
  name: string;
}

// null: a CLI ainda não foi sincronizada.
export type ModelCatalogs = Record<Cli, { models: CliModel[]; syncedAt: string } | null>;

export interface ModelSync extends Pick<Attempt, "cli" | "failureReason" | "message"> {
  status: Exclude<AttemptStatus, "running">;
}

export async function getModelCatalogs(): Promise<ModelCatalogs> {
  const { modelCatalogs } = await request<{ modelCatalogs: ModelCatalogs }>("/settings/model-catalogs");
  return modelCatalogs;
}

// Pergunta os modelos às CLIs. Não gera nada, mas só acontece por ação do usuário.
export function syncModelCatalogs(): Promise<{ syncs: ModelSync[]; modelCatalogs: ModelCatalogs }> {
  return request("/settings/model-catalogs/sync", { method: "POST" });
}

// Chamada paga à IA: só por ação explícita do usuário.
export async function testConnection(): Promise<ConnectionTest> {
  const { connectionTest } = await request<{ connectionTest: ConnectionTest }>("/settings/connection-test", {
    method: "POST",
  });
  return connectionTest;
}

// O avaliador ativo e, de cada um, o modelo e se há credencial no ambiente do backend.
export interface AssessorSettings {
  active: AssessorId;
  assessors: { id: AssessorId; model: string; configured: boolean }[];
}

// Desfecho de um teste do avaliador: o modelo pedido, o que respondeu e, se falhou, por quê.
export interface AssessorConnectionTest {
  assessor: AssessorId;
  requestedModel: string;
  assessorModel: string | null;
  status: "completed" | "failed";
  failureReason: AssessorFailureReason | null;
  message: string | null;
}

export async function getAssessorSettings(): Promise<AssessorSettings> {
  const { assessorSettings } = await request<{ assessorSettings: AssessorSettings }>("/settings/assessor");
  return assessorSettings;
}

// As próximas Avaliações passam a ser deste avaliador; as já feitas ficam com o seu.
export async function activateAssessor(assessor: AssessorId): Promise<AssessorSettings> {
  const { assessorSettings } = await request<{ assessorSettings: AssessorSettings }>("/settings/assessor", {
    method: "PUT",
    body: JSON.stringify({ assessor }),
  });
  return assessorSettings;
}

// Chamada paga ao avaliador: só por ação explícita do usuário.
export async function testAssessor(assessor: AssessorId): Promise<AssessorConnectionTest> {
  const { connectionTest } = await request<{ connectionTest: AssessorConnectionTest }>("/settings/assessor/connection-test", {
    method: "POST",
    body: JSON.stringify({ assessor }),
  });
  return connectionTest;
}

export async function getFinalReview(processId: string): Promise<FinalReview> {
  const { finalReview } = await request<{ finalReview: FinalReview }>(`${processPath(processId)}/final-review`);
  return finalReview;
}

// Finaliza o Processo sobre a Revisão final que você viu: congela a Decisão e o relatório.
export async function finalizeProcess(processId: string, fingerprint: string): Promise<Finalization> {
  const { finalization } = await request<{ finalization: Finalization }>(`${processPath(processId)}/finalization`, {
    method: "POST",
    body: JSON.stringify({ fingerprint }),
  });
  return finalization;
}

export async function getFinalization(processId: string): Promise<Finalization> {
  const { finalization } = await request<{ finalization: Finalization }>(`${processPath(processId)}/finalization`);
  return finalization;
}

// Abre uma Reconsideração do Processo finalizado: um Processo novo, aberto, com a cópia do que ele
// registrou. O finalizado continua como está.
export async function reconsiderProcess(processId: string): Promise<ProcessDetail> {
  const { process } = await request<{ process: ProcessDetail }>(`${processPath(processId)}/reconsiderations`, { method: "POST" });
  return process;
}

// Abre um Desdobramento do Processo finalizado: um Processo novo para o problema descrito, com as respostas
// escolhidas (pelas Versões) como Respostas herdadas, a reconfirmar. O finalizado continua como está.
export async function spinOffProcess(processId: string, description: string, answerVersionIds: string[]): Promise<ProcessDetail> {
  const { process } = await request<{ process: ProcessDetail }>(`${processPath(processId)}/spinoffs`, {
    method: "POST",
    body: JSON.stringify({ description, answerVersionIds }),
  });
  return process;
}

export type ReportFormat = "md" | "pdf";

// Baixa o relatório congelado no formato pedido; o backend gera o arquivo a cada pedido, sem mudar
// nada, então uma falha pode ser tentada de novo.
export async function downloadReport(processId: string, format: ReportFormat): Promise<void> {
  const response = await fetch(`/api${processPath(processId)}/report.${format}`);
  if (!response.ok) throw apiErrorOf(response, await response.json().catch(() => undefined));
  const filename = /filename="([^"]+)"/.exec(response.headers.get("content-disposition") ?? "")?.[1] ?? `relatorio.${format}`;
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  // Revogado já, o endereço pode cancelar o download antes de ele começar (Firefox, Safari).
  setTimeout(() => URL.revokeObjectURL(url));
}
