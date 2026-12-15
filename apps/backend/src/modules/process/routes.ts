import type { FastifyPluginAsync } from "fastify";
import type { Db } from "../../db/database.ts";
import { comparisonCellsOf, comparisonDimensions, isCli, type Cli } from "../ai/assistant.ts";
import type { ConfirmationRef } from "../assessments/impact-assessments.ts";
import type { StageAssessments } from "../assessments/stage-assessments.ts";
import { reportDocument, type ReportDocument } from "../reports/report-document.ts";
import { reportMarkdown } from "../reports/report-markdown.ts";
import { reportPdf } from "../reports/report-pdf.ts";
import type { AnswerChange, AnswerValue, Answers } from "./answers.ts";
import type { Blocks } from "./blocks.ts";
import type { ChoiceRequest, ChosenOptions } from "./chosen-options.ts";
import type { ComparisonMatrix, ComparisonRecord } from "./comparison-matrix.ts";
import type { ConflictConstraintRevision, ConflictDecision, Conflicts } from "./conflicts.ts";
import type { ConstraintReassessments } from "./constraint-reassessments.ts";
import {
  itemPaths,
  type ConstraintRevisionRequest,
  type ConstraintsAndPreferences,
  type ItemKind,
  type ItemReplacement,
  type ItemStatement,
} from "./constraints-and-preferences.ts";
import type { ExecutionPlan, PlanDecision } from "./execution-plan.ts";
import type { Reconsiderations, SpinoffRequest, Spinoffs } from "./derivations.ts";
import type { Finalization } from "./finalization.ts";
import { optionChecksOf } from "./option-checks.ts";
import type { OptionDecision, Options, OptionStatement, UserOption } from "./options.ts";
import type { Pendencies } from "./pendencies.ts";
import type { ProblemStatements, StatementConfirmation } from "./problem-statement.ts";
import type { ImpactDecision, Reassessments } from "./reassessments.ts";
import type { Recommendations } from "./recommendations.ts";
import { processDetailOf } from "./process-detail.ts";
import { createProcess, findProcess, listProcesses } from "./process.ts";
import type { StagePointCoverage } from "./stage-point-coverage.ts";
import type { StageConfirmations, StageConfirmationRequest } from "./stage-confirmations.ts";
import { isStage } from "./stage.ts";
import type { SynthesisConfirmation, Syntheses } from "./syntheses.ts";
import { understandingOf } from "./understanding.ts";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// A descrição é guardada como digitada; só se recusa texto ausente ou em branco.
function descriptionFrom(body: unknown): string | undefined {
  if (typeof body !== "object" || body === null || !("description" in body)) return undefined;
  const { description } = body;
  return typeof description === "string" && description.trim() !== "" ? description : undefined;
}

// O problema novo de um Desdobramento e as Versões da origem a herdar (nenhuma, se omitidas).
function spinoffRequestFrom(body: unknown): { ok: true; request: SpinoffRequest } | { ok: false; error: "description_required" | "invalid_answer_version_ids" } {
  const description = descriptionFrom(body);
  if (description === undefined) return { ok: false, error: "description_required" };
  const { answerVersionIds = [] } = body as Record<string, unknown>;
  if (!Array.isArray(answerVersionIds) || answerVersionIds.some((id) => typeof id !== "string" || !uuidPattern.test(id))) {
    return { ok: false, error: "invalid_answer_version_ids" };
  }
  return { ok: true, request: { description, answerVersionIds } };
}

// Texto do enunciado a confirmar e, opcionalmente, a proposta da IA de que ele partiu.
function confirmationFrom(body: unknown): StatementConfirmation | undefined {
  if (typeof body !== "object" || body === null) return undefined;
  const { statement, proposalId = null } = body as Record<string, unknown>;
  if (typeof statement !== "string" || statement.trim() === "") return undefined;
  if (proposalId !== null && (typeof proposalId !== "string" || !uuidPattern.test(proposalId))) return undefined;
  return { statement, proposalId };
}

const isChoiceIndex = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0;

// Alternativas escolhidas ou texto livre, nunca os dois. Se casam com a Pergunta, o módulo decide.
function answerValueFrom(body: Record<string, unknown>): AnswerValue | undefined {
  const { selectedChoices, text } = body;
  if (selectedChoices !== undefined && text !== undefined) return undefined;
  if (Array.isArray(selectedChoices) && selectedChoices.every(isChoiceIndex)) return { selectedChoices };
  if (typeof text === "string") return { text };
  return undefined;
}

function answerChangeFrom(body: unknown): AnswerChange | undefined {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return undefined;
  const { basedOnVersionId } = body as Record<string, unknown>;
  if (basedOnVersionId !== null && (typeof basedOnVersionId !== "string" || !uuidPattern.test(basedOnVersionId))) {
    return undefined;
  }
  const value = answerValueFrom(body as Record<string, unknown>);
  return value && { value, basedOnVersionId };
}

// Texto da síntese a confirmar, a proposta da IA que o usuário viu e os Pontos que ele dá por cobertos.
function synthesisConfirmationFrom(body: unknown): SynthesisConfirmation | undefined {
  if (typeof body !== "object" || body === null) return undefined;
  const { proposalId, synthesis, coveredStagePoints } = body as Record<string, unknown>;
  if (typeof synthesis !== "string" || synthesis.trim() === "") return undefined;
  if (typeof proposalId !== "string" || !uuidPattern.test(proposalId)) return undefined;
  if (!Array.isArray(coveredStagePoints) || !coveredStagePoints.every((key) => typeof key === "string")) return undefined;
  return { proposalId, synthesis, coveredStagePoints };
}

// O texto do campo dado (uma justificativa, um esclarecimento); ausente ou em branco, nenhum.
function filledTextFrom(body: unknown, field: "justification" | "clarification"): string | undefined {
  if (typeof body !== "object" || body === null) return undefined;
  const text = (body as Record<string, unknown>)[field];
  return typeof text === "string" && text.trim() !== "" ? text : undefined;
}

const optionalText = (value: unknown): value is string | null | undefined =>
  value === undefined || value === null || typeof value === "string";

// O que a Restrição ou Preferência diz e, opcionalmente, o escopo e a unidade. Os espaços, o módulo tira.
function itemStatementFrom(body: unknown): ItemStatement | undefined {
  if (typeof body !== "object" || body === null) return undefined;
  const { statement, scope, unit } = body as Record<string, unknown>;
  if (typeof statement !== "string" || statement.trim() === "") return undefined;
  if (!optionalText(scope) || !optionalText(unit)) return undefined;
  return { statement, scope: scope ?? null, unit: unit ?? null };
}

// O que a Opção é e, opcionalmente, o que ela envolve. Os espaços, o módulo tira.
function optionStatementFrom(body: unknown): OptionStatement | undefined {
  if (typeof body !== "object" || body === null) return undefined;
  const { statement, description } = body as Record<string, unknown>;
  if (typeof statement !== "string" || statement.trim() === "" || !optionalText(description)) return undefined;
  return { statement, description: description ?? null };
}

// A Opção do usuário, com os Pontos da Etapa O que ela representa, se algum. Se as chaves são
// da Etapa O, o módulo decide.
function userOptionFrom(body: unknown): UserOption | undefined {
  const option = optionStatementFrom(body);
  const { stagePoints = [] } = (body ?? {}) as Record<string, unknown>;
  if (!option || !Array.isArray(stagePoints) || !stagePoints.every((key) => typeof key === "string")) return undefined;
  return { ...option, stagePoints };
}

// A sugestão editada, ao aceitá-la; sem corpo ou sem `statement`, aceita como veio.
function editedOptionFrom(body: unknown): { ok: true; edited: OptionStatement | null } | { ok: false } {
  if (body === undefined || body === null) return { ok: true, edited: null };
  if (typeof body !== "object") return { ok: false };
  if ((body as Record<string, unknown>).statement === undefined) return { ok: true, edited: null };
  const edited = optionStatementFrom(body);
  return edited ? { ok: true, edited } : { ok: false };
}

const isUuid = (value: unknown): value is string => typeof value === "string" && uuidPattern.test(value);

// A linha da matriz: texto em cada dimensão e, se partiu de uma, a Recomendação que a sugeriu. Nada
// além disso: a matriz não tem nota nem peso.
function comparisonFrom(body: unknown): ComparisonRecord | undefined {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return undefined;
  const fields = body as Record<string, unknown>;
  const allowed: string[] = [...comparisonDimensions, "recommendationId"];
  if (Object.keys(fields).some((key) => !allowed.includes(key))) return undefined;
  if (!comparisonDimensions.every((dimension) => typeof fields[dimension] === "string" && fields[dimension].trim() !== "")) return undefined;
  const { recommendationId = null } = fields;
  if (recommendationId !== null && !isUuid(recommendationId)) return undefined;
  return { cells: comparisonCellsOf((dimension) => fields[dimension] as string), recommendationId };
}

// A Opção escolhida e o motivo de cada descarte. Se são as Opções certas, o módulo decide.
function choiceFrom(body: unknown): ChoiceRequest | undefined {
  if (typeof body !== "object" || body === null) return undefined;
  const { optionId, discards } = body as Record<string, unknown>;
  if (!isUuid(optionId) || !Array.isArray(discards)) return undefined;
  const parsed = discards.map((discard: unknown) => {
    if (typeof discard !== "object" || discard === null) return undefined;
    const { optionId: discarded, reason } = discard as Record<string, unknown>;
    return isUuid(discarded) && typeof reason === "string" && reason.trim() !== "" ? { optionId: discarded, reason } : undefined;
  });
  if (parsed.some((discard) => discard === undefined)) return undefined;
  return { optionId, discards: parsed as ChoiceRequest["discards"] };
}

// O texto de um elemento do Plano de execução. Os espaços, o módulo tira.
function planElementTextFrom(body: unknown): string | undefined {
  if (typeof body !== "object" || body === null) return undefined;
  const { text } = body as Record<string, unknown>;
  return typeof text === "string" && text.trim() !== "" ? text : undefined;
}

// A Avaliação de compatibilidade que o usuário viu e, se houver, a justificativa para manter o elemento.
function planDecisionFrom(body: unknown): PlanDecision | undefined {
  if (typeof body !== "object" || body === null) return undefined;
  const { planAssessmentId } = body as Record<string, unknown>;
  if (!isUuid(planAssessmentId)) return undefined;
  return { planAssessmentId, justification: filledTextFrom(body, "justification")?.trim() ?? null };
}

// A impressão digital da Revisão final que o usuário viu e confirma.
function fingerprintFrom(body: unknown): string | undefined {
  if (typeof body !== "object" || body === null) return undefined;
  const { fingerprint } = body as Record<string, unknown>;
  return typeof fingerprint === "string" && /^[0-9a-f]{64}$/.test(fingerprint) ? fingerprint : undefined;
}

// A chave de um elemento do plano é a de um Ponto de E; se é uma delas, o módulo decide.
const planElementPattern = /^[a-z_]+$/;

// A Avaliação que o usuário viu (a concluída ou a que falhou) e, se houver, a justificativa.
function stageConfirmationFrom(body: unknown): StageConfirmationRequest | undefined {
  if (typeof body !== "object" || body === null) return undefined;
  const { stageAssessmentId } = body as Record<string, unknown>;
  if (stageAssessmentId !== null && (typeof stageAssessmentId !== "string" || !uuidPattern.test(stageAssessmentId))) {
    return undefined;
  }
  return { stageAssessmentId, justification: filledTextFrom(body, "justification")?.trim() ?? null };
}

// A Confirmação afetada: a síntese de um Bloco ou a de uma Etapa.
function confirmationRefFrom(value: unknown): ConfirmationRef | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const { kind, blockId, stage } = value as Record<string, unknown>;
  if (kind === "block_synthesis" && typeof blockId === "string" && uuidPattern.test(blockId)) return { kind, blockId };
  if (kind === "stage" && typeof stage === "string" && isStage(stage)) return { kind, stage };
  return undefined;
}

// A decisão do usuário sobre o impacto, quando o avaliador não teve certeza ou não respondeu.
function impactDecisionFrom(body: unknown): Omit<ImpactDecision, "answerVersionId"> | undefined {
  if (typeof body !== "object" || body === null) return undefined;
  const { confirmation, impactAssessmentId, decision } = body as Record<string, unknown>;
  const ref = confirmationRefFrom(confirmation);
  if (!ref || typeof impactAssessmentId !== "string" || !uuidPattern.test(impactAssessmentId)) return undefined;
  if (decision !== "open_pendency" && decision !== "keep_confirmation") return undefined;
  return { confirmation: ref, impactAssessmentId, decision };
}

// O texto corrigido da síntese, ao reconfirmá-la; sem corpo ou sem `synthesis`, reconfirma como está.
function correctedSynthesisFrom(body: unknown): { ok: true; synthesis: string | null } | { ok: false } {
  if (body === undefined || body === null) return { ok: true, synthesis: null };
  if (typeof body !== "object") return { ok: false };
  const { synthesis } = body as Record<string, unknown>;
  if (synthesis === undefined || synthesis === null) return { ok: true, synthesis: null };
  return typeof synthesis === "string" && synthesis.trim() !== "" ? { ok: true, synthesis } : { ok: false };
}

// A decisão do usuário sobre pares de conflito em que o avaliador não teve certeza ou não respondeu.
function conflictDecisionFrom(body: unknown): ConflictDecision | undefined {
  if (typeof body !== "object" || body === null) return undefined;
  const { conflictAssessmentId, pairIds, decision } = body as Record<string, unknown>;
  if (typeof conflictAssessmentId !== "string" || !uuidPattern.test(conflictAssessmentId)) return undefined;
  if (!Array.isArray(pairIds) || pairIds.length === 0 || !pairIds.every((id) => typeof id === "string" && uuidPattern.test(id))) {
    return undefined;
  }
  if (decision !== "open_pendency" && decision !== "dismiss") return undefined;
  return { conflictAssessmentId, pairIds, decision };
}

// A decisão do usuário sobre pares Opção × Restrição em que o avaliador não teve certeza ou não respondeu.
function optionDecisionFrom(body: unknown): OptionDecision | undefined {
  if (typeof body !== "object" || body === null) return undefined;
  const { optionAssessmentId, pairIds, decision } = body as Record<string, unknown>;
  if (typeof optionAssessmentId !== "string" || !uuidPattern.test(optionAssessmentId)) return undefined;
  if (!Array.isArray(pairIds) || pairIds.length === 0 || !pairIds.every((id) => typeof id === "string" && uuidPattern.test(id))) {
    return undefined;
  }
  if (decision !== "violates" && decision !== "complies") return undefined;
  return { optionAssessmentId, pairIds, decision };
}

// O que substitui a Restrição revista, se houver: uma Restrição nova ou uma Preferência.
function itemReplacementFrom(value: unknown): { ok: true; replacement: ItemReplacement | null } | { ok: false } {
  if (value === undefined || value === null) return { ok: true, replacement: null };
  if (typeof value !== "object") return { ok: false };
  const { kind } = value as Record<string, unknown>;
  const item = itemStatementFrom(value);
  if ((kind !== "constraint" && kind !== "preference") || !item) return { ok: false };
  return { ok: true, replacement: { kind, item } };
}

// A Restrição revista, a que a substitui (se houver) e uma nota opcional.
function revisionRequestFrom(body: unknown): ConstraintRevisionRequest | undefined {
  if (typeof body !== "object" || body === null) return undefined;
  const { replacement, note } = body as Record<string, unknown>;
  if (!optionalText(note)) return undefined;
  const replaced = itemReplacementFrom(replacement);
  if (!replaced.ok) return undefined;
  return { replacement: replaced.replacement, note: note ?? null };
}

// Na resolução de um conflito, a Restrição a rever vem no corpo.
function constraintRevisionFrom(body: unknown): ConflictConstraintRevision | undefined {
  const request = revisionRequestFrom(body);
  const { constraintId } = (body ?? {}) as Record<string, unknown>;
  if (!request || typeof constraintId !== "string" || !uuidPattern.test(constraintId)) return undefined;
  return { constraintId, ...request };
}

// A CLI que o usuário escolheu para uma nova tentativa; sem corpo ou sem `cli`, nenhuma escolha
// (a tentativa segue com a CLI da anterior). Uma CLI que não existe é recusada.
function attemptCliFrom(body: unknown): { ok: true; cli: Cli | undefined } | { ok: false } {
  if (body === undefined || body === null) return { ok: true, cli: undefined };
  if (typeof body !== "object") return { ok: false };
  const { cli } = body as Record<string, unknown>;
  if (cli === undefined) return { ok: true, cli: undefined };
  return isCli(cli) ? { ok: true, cli } : { ok: false };
}

const errorStatus = {
  process_not_found: 404,
  process_not_open: 409,
  refinement_already_requested: 409,
  refinement_not_requested: 409,
  attempt_in_progress: 409,
  refinement_completed: 409,
  problem_statement_confirmed: 409,
  unknown_proposal: 422,
  problem_statement_not_confirmed: 409,
  block_already_requested: 409,
  block_request_not_found: 404,
  block_generated: 409,
  question_not_found: 404,
  invalid_answer: 422,
  superseded_version: 409,
  invalid_draft: 422,
  synthesis_not_confirmed: 409,
  no_open_stage_points: 409,
  block_not_found: 404,
  synthesis_confirmed: 409,
  block_incomplete: 409,
  synthesis_already_requested: 409,
  synthesis_request_not_found: 404,
  synthesis_generated: 409,
  unknown_synthesis: 422,
  synthesis_outdated: 409,
  invalid_coverage: 422,
  question_answered: 409,
  already_unknown: 409,
  stage_point_not_found: 404,
  stage_point_closed: 409,
  stage_not_found: 404,
  stage_not_current: 409,
  open_stage_points: 409,
  nothing_to_assess: 409,
  blocking_pendencies: 409,
  unknown_assessment: 422,
  assessment_outdated: 409,
  assessment_required: 409,
  justification_required: 422,
  cli_model_not_configured: 409,
  constraint_not_found: 404,
  preference_not_found: 404,
  already_withdrawn: 409,
  absence_not_allowed: 422,
  no_constraint_or_preference: 409,
  undecided_reassessments: 409,
  reassessment_not_found: 404,
  impact_assessed: 409,
  reassessment_decided: 409,
  pendency_not_found: 404,
  pendency_resolved: 409,
  synthesis_not_applicable: 422,
  undecided_conflicts: 409,
  block_attempt_in_progress: 409,
  conflict_check_not_found: 404,
  conflict_assessed: 409,
  conflict_pair_not_found: 404,
  conflict_decided: 409,
  resolution_question_generated: 409,
  option_proposal_already_requested: 409,
  option_proposal_not_found: 404,
  options_proposed: 409,
  option_not_found: 404,
  option_not_suggested: 409,
  option_discarded: 409,
  invalid_stage_points: 422,
  option_check_not_found: 404,
  option_check_assessed: 409,
  option_pair_not_found: 404,
  option_pair_decided: 409,
  pending_option_suggestions: 409,
  undecided_options: 409,
  no_viable_option: 409,
  stage_point_covered_by_choice: 409,
  option_not_accepted: 409,
  option_inviable: 409,
  unknown_recommendation: 422,
  recommendation_already_requested: 409,
  recommendation_not_found: 404,
  recommendation_made: 409,
  option_not_choosable: 409,
  invalid_discards: 422,
  discard_reasons_required: 422,
  choice_required: 409,
  chosen_option_not_viable: 409,
  stage_point_covered_by_plan: 409,
  execution_confirmed: 409,
  plan_element_not_found: 404,
  plan_element_not_recorded: 409,
  plan_element_decided: 409,
  execution_plan_incomplete: 409,
  undecided_plan_compatibility: 409,
  execution_not_confirmed: 409,
  ai_request_in_progress: 409,
  final_review_outdated: 409,
  process_not_finalized: 409,
  invalid_inherited_answers: 422,
} as const;

// As exportações do relatório congelado, cada uma na sua extensão.
const reportExports: { extension: "md" | "pdf"; contentType: string; render: (document: ReportDocument) => string | Promise<Buffer> }[] = [
  { extension: "md", contentType: "text/markdown; charset=utf-8", render: reportMarkdown },
  { extension: "pdf", contentType: "application/pdf", render: reportPdf },
];

// Restrições e Preferências seguem as mesmas rotas, cada uma no seu caminho.
const itemKinds: ItemKind[] = ["constraint", "preference"];

export const processRoutes =
  ({
    db,
    problemStatements,
    blocks,
    answers,
    syntheses,
    pendencies,
    stagePointCoverage,
    stageAssessments,
    stageConfirmations,
    constraintsAndPreferences,
    reassessments,
    constraintReassessments,
    conflicts,
    options,
    comparisonMatrix,
    recommendations,
    chosenOptions,
    executionPlan,
    finalization,
    reconsiderations,
    spinoffs,
  }: {
    db: Db;
    problemStatements: ProblemStatements;
    blocks: Blocks;
    answers: Answers;
    syntheses: Syntheses;
    pendencies: Pendencies;
    stagePointCoverage: StagePointCoverage;
    stageAssessments: StageAssessments;
    stageConfirmations: StageConfirmations;
    constraintsAndPreferences: ConstraintsAndPreferences;
    reassessments: Reassessments;
    constraintReassessments: ConstraintReassessments;
    conflicts: Conflicts;
    options: Options;
    comparisonMatrix: ComparisonMatrix;
    recommendations: Recommendations;
    chosenOptions: ChosenOptions;
    executionPlan: ExecutionPlan;
    finalization: Finalization;
    reconsiderations: Reconsiderations;
    spinoffs: Spinoffs;
  }): FastifyPluginAsync =>
  async (app) => {
    app.post("/processes", async (request, reply) => {
      const description = descriptionFrom(request.body);
      if (description === undefined) return reply.code(400).send({ error: "description_required" });
      const process = await createProcess(db, description);
      return reply.code(201).send({ process });
    });

    app.get("/processes", async () => ({ processes: await listProcesses(db) }));

    async function processDetail(id: string) {
      return uuidPattern.test(id) ? processDetailOf(db, id) : undefined;
    }

    app.get<{ Params: { id: string } }>("/processes/:id", async (request, reply) => {
      const process = await processDetail(request.params.id);
      if (!process) return reply.code(404).send({ error: "process_not_found" });
      return { process };
    });

    app.get<{ Params: { id: string } }>("/processes/:id/understanding", async (request, reply) => {
      const process = await processDetail(request.params.id);
      if (!process) return reply.code(404).send({ error: "process_not_found" });
      return { understanding: understandingOf(process) };
    });

    app.post<{ Params: { id: string } }>("/processes/:id/problem-statement/refinement", async (request, reply) => {
      const { id } = request.params;
      if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
      const result = await problemStatements.requestRefinement(id);
      if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
      return reply.code(202).send({ refinement: result.refinement });
    });

    app.post<{ Params: { id: string } }>(
      "/processes/:id/problem-statement/refinement/attempts",
      async (request, reply) => {
        const { id } = request.params;
        if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
        const chosen = attemptCliFrom(request.body);
        if (!chosen.ok) return reply.code(400).send({ error: "invalid_cli" });
        const result = await problemStatements.newRefinementAttempt(id, chosen.cli);
        if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
        return reply.code(202).send({ refinement: result.refinement });
      },
    );

    app.post<{ Params: { id: string } }>("/processes/:id/problem-statement/confirmation", async (request, reply) => {
      const { id } = request.params;
      if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
      const confirmation = confirmationFrom(request.body);
      if (!confirmation) return reply.code(400).send({ error: "statement_required" });
      const result = await problemStatements.confirm(id, confirmation);
      if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
      return reply.code(201).send({ problemStatement: result.problemStatement });
    });

    app.post<{ Params: { id: string } }>("/processes/:id/block-requests", async (request, reply) => {
      const { id } = request.params;
      if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
      const result = await blocks.request(id);
      if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
      return reply.code(202).send({ blockRequest: result.blockRequest });
    });

    app.post<{ Params: { id: string; requestId: string } }>(
      "/processes/:id/block-requests/:requestId/attempts",
      async (request, reply) => {
        const { id, requestId } = request.params;
        if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
        if (!uuidPattern.test(requestId)) return reply.code(404).send({ error: "block_request_not_found" });
        const chosen = attemptCliFrom(request.body);
        if (!chosen.ok) return reply.code(400).send({ error: "invalid_cli" });
        const result = await blocks.newAttempt(id, requestId, chosen.cli);
        if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
        return reply.code(202).send({ blockRequest: result.blockRequest });
      },
    );

    app.post<{ Params: { id: string; questionId: string } }>(
      "/processes/:id/questions/:questionId/answer/versions",
      async (request, reply) => {
        const { id, questionId } = request.params;
        if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
        if (!uuidPattern.test(questionId)) return reply.code(404).send({ error: "question_not_found" });
        const change = answerChangeFrom(request.body);
        if (!change) return reply.code(400).send({ error: "answer_required" });
        const result = await answers.record(id, questionId, change);
        if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
        return reply.code(201).send({ answerVersion: result.answerVersion });
      },
    );

    app.put<{ Params: { id: string; questionId: string } }>(
      "/processes/:id/questions/:questionId/answer/draft",
      async (request, reply) => {
        const { id, questionId } = request.params;
        if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
        if (!uuidPattern.test(questionId)) return reply.code(404).send({ error: "question_not_found" });
        const change = answerChangeFrom(request.body);
        if (!change) return reply.code(400).send({ error: "draft_required" });
        const result = await answers.saveDraft(id, questionId, change);
        if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
        return { draft: result.draft };
      },
    );

    app.delete<{ Params: { id: string; questionId: string } }>(
      "/processes/:id/questions/:questionId/answer/draft",
      async (request, reply) => {
        const { id, questionId } = request.params;
        if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
        if (!uuidPattern.test(questionId)) return reply.code(404).send({ error: "question_not_found" });
        const result = await answers.discardDraft(id, questionId);
        if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
        return reply.code(204).send();
      },
    );

    app.post<{ Params: { id: string; blockId: string } }>(
      "/processes/:id/blocks/:blockId/synthesis-requests",
      async (request, reply) => {
        const { id, blockId } = request.params;
        if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
        if (!uuidPattern.test(blockId)) return reply.code(404).send({ error: "block_not_found" });
        const result = await syntheses.request(id, blockId);
        if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
        return reply.code(202).send({ synthesisRequest: result.synthesisRequest });
      },
    );

    app.post<{ Params: { id: string; blockId: string; requestId: string } }>(
      "/processes/:id/blocks/:blockId/synthesis-requests/:requestId/attempts",
      async (request, reply) => {
        const { id, blockId, requestId } = request.params;
        if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
        if (!uuidPattern.test(blockId)) return reply.code(404).send({ error: "block_not_found" });
        if (!uuidPattern.test(requestId)) return reply.code(404).send({ error: "synthesis_request_not_found" });
        const chosen = attemptCliFrom(request.body);
        if (!chosen.ok) return reply.code(400).send({ error: "invalid_cli" });
        const result = await syntheses.newAttempt(id, blockId, requestId, chosen.cli);
        if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
        return reply.code(202).send({ synthesisRequest: result.synthesisRequest });
      },
    );

    app.post<{ Params: { id: string; blockId: string } }>(
      "/processes/:id/blocks/:blockId/synthesis/confirmation",
      async (request, reply) => {
        const { id, blockId } = request.params;
        if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
        if (!uuidPattern.test(blockId)) return reply.code(404).send({ error: "block_not_found" });
        const confirmation = synthesisConfirmationFrom(request.body);
        if (!confirmation) return reply.code(400).send({ error: "synthesis_required" });
        const result = await syntheses.confirm(id, blockId, confirmation);
        if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
        return reply.code(201).send({ synthesis: result.synthesis });
      },
    );

    app.post<{ Params: { id: string; questionId: string } }>(
      "/processes/:id/questions/:questionId/unknown-information",
      async (request, reply) => {
        const { id, questionId } = request.params;
        if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
        if (!uuidPattern.test(questionId)) return reply.code(404).send({ error: "question_not_found" });
        const result = await pendencies.markUnknown(id, questionId);
        if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
        return reply.code(201).send({ pendency: result.pendency });
      },
    );

    app.post<{ Params: { id: string; key: string } }>(
      "/processes/:id/stage-points/:key/inapplicability",
      async (request, reply) => {
        const { id, key } = request.params;
        if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
        const justification = filledTextFrom(request.body, "justification");
        if (justification === undefined) return reply.code(400).send({ error: "justification_required" });
        const result = await stagePointCoverage.declareInapplicable(id, key, justification);
        if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
        return reply.code(201).send({ stagePoint: result.stagePoint });
      },
    );

    app.post<{ Params: { id: string; key: string } }>("/processes/:id/stage-points/:key/absence", async (request, reply) => {
      const { id, key } = request.params;
      if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
      const result = await stagePointCoverage.recordAbsence(id, key);
      if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
      return reply.code(201).send({ stagePoint: result.stagePoint });
    });

    app.post<{ Params: { id: string; stage: string } }>("/processes/:id/stages/:stage/assessments", async (request, reply) => {
      const { id, stage } = request.params;
      if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
      if (!isStage(stage)) return reply.code(404).send({ error: "stage_not_found" });
      const result = await stageAssessments.request(id, stage);
      if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
      return reply.code(201).send({ stageAssessment: result.stageAssessment });
    });

    app.post<{ Params: { id: string; stage: string } }>("/processes/:id/stages/:stage/confirmation", async (request, reply) => {
      const { id, stage } = request.params;
      if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
      if (!isStage(stage)) return reply.code(404).send({ error: "stage_not_found" });
      const confirmation = stageConfirmationFrom(request.body);
      if (!confirmation) return reply.code(400).send({ error: "stage_assessment_id_required" });
      const result = await stageConfirmations.confirm(id, stage, confirmation);
      if (!result.ok) {
        // Com o erro, o que o explica: as Pendências que bloqueiam ou os impedimentos das Opções.
        const { ok: _, ...body } = result;
        return reply.code(errorStatus[result.error]).send(body);
      }
      return reply.code(201).send({ stageConfirmation: result.stageConfirmation });
    });

    app.post<{ Params: { id: string; versionId: string } }>(
      "/processes/:id/answer-versions/:versionId/impact-assessments",
      async (request, reply) => {
        const { id, versionId } = request.params;
        if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
        if (!uuidPattern.test(versionId)) return reply.code(404).send({ error: "reassessment_not_found" });
        const confirmation = confirmationRefFrom((request.body as Record<string, unknown> | undefined)?.confirmation);
        if (!confirmation) return reply.code(400).send({ error: "confirmation_required" });
        const result = await reassessments.retry(id, versionId, confirmation);
        if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
        return reply.code(201).send({ impactAssessment: result.impactAssessment });
      },
    );

    app.post<{ Params: { id: string; versionId: string } }>(
      "/processes/:id/answer-versions/:versionId/impact-decision",
      async (request, reply) => {
        const { id, versionId } = request.params;
        if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
        if (!uuidPattern.test(versionId)) return reply.code(404).send({ error: "reassessment_not_found" });
        const decision = impactDecisionFrom(request.body);
        if (!decision) return reply.code(400).send({ error: "decision_required" });
        const result = await reassessments.decide(id, { answerVersionId: versionId, ...decision });
        if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
        return reply.code(201).send({ pendency: result.pendency });
      },
    );

    // O impacto de uma Revisão de Restrição, sobre uma Confirmação de Etapa.
    app.post<{ Params: { id: string; revisionId: string } }>(
      "/processes/:id/constraint-revisions/:revisionId/impact-assessments",
      async (request, reply) => {
        const { id, revisionId } = request.params;
        if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
        if (!uuidPattern.test(revisionId)) return reply.code(404).send({ error: "reassessment_not_found" });
        const confirmation = confirmationRefFrom((request.body as Record<string, unknown> | undefined)?.confirmation);
        if (confirmation?.kind !== "stage") return reply.code(400).send({ error: "confirmation_required" });
        const result = await constraintReassessments.retry(id, revisionId, confirmation.stage);
        if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
        return reply.code(201).send({ impactAssessment: result.impactAssessment });
      },
    );

    app.post<{ Params: { id: string; revisionId: string } }>(
      "/processes/:id/constraint-revisions/:revisionId/impact-decision",
      async (request, reply) => {
        const { id, revisionId } = request.params;
        if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
        if (!uuidPattern.test(revisionId)) return reply.code(404).send({ error: "reassessment_not_found" });
        const decision = impactDecisionFrom(request.body);
        if (decision?.confirmation.kind !== "stage") return reply.code(400).send({ error: "decision_required" });
        const result = await constraintReassessments.decide(id, {
          constraintRevisionId: revisionId,
          stage: decision.confirmation.stage,
          impactAssessmentId: decision.impactAssessmentId,
          decision: decision.decision,
        });
        if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
        return reply.code(201).send({ pendency: result.pendency });
      },
    );

    app.post<{ Params: { id: string; pendencyId: string } }>(
      "/processes/:id/pendencies/:pendencyId/reconfirmation",
      async (request, reply) => {
        const { id, pendencyId } = request.params;
        if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
        if (!uuidPattern.test(pendencyId)) return reply.code(404).send({ error: "pendency_not_found" });
        const corrected = correctedSynthesisFrom(request.body);
        if (!corrected.ok) return reply.code(400).send({ error: "invalid_synthesis" });
        const result = await reassessments.reconfirm(id, pendencyId, corrected.synthesis);
        if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
        return { pendency: result.pendency };
      },
    );

    app.post<{ Params: { id: string; checkId: string } }>(
      "/processes/:id/conflict-checks/:checkId/conflict-assessments",
      async (request, reply) => {
        const { id, checkId } = request.params;
        if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
        if (!uuidPattern.test(checkId)) return reply.code(404).send({ error: "conflict_check_not_found" });
        const result = await conflicts.retry(id, checkId);
        if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
        return reply.code(201).send({ conflictCheck: result.conflictCheck });
      },
    );

    app.post<{ Params: { id: string; checkId: string } }>("/processes/:id/conflict-checks/:checkId/decision", async (request, reply) => {
      const { id, checkId } = request.params;
      if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
      if (!uuidPattern.test(checkId)) return reply.code(404).send({ error: "conflict_check_not_found" });
      const decision = conflictDecisionFrom(request.body);
      if (!decision) return reply.code(400).send({ error: "decision_required" });
      const result = await conflicts.decide(id, checkId, decision);
      if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
      return reply.code(201).send({ pendencies: result.pendencies });
    });

    app.post<{ Params: { id: string; pendencyId: string } }>(
      "/processes/:id/pendencies/:pendencyId/clarification",
      async (request, reply) => {
        const { id, pendencyId } = request.params;
        if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
        if (!uuidPattern.test(pendencyId)) return reply.code(404).send({ error: "pendency_not_found" });
        const clarification = filledTextFrom(request.body, "clarification");
        if (clarification === undefined) return reply.code(400).send({ error: "clarification_required" });
        const result = await conflicts.clarify(id, pendencyId, clarification);
        if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
        return { pendency: result.pendency };
      },
    );

    app.post<{ Params: { id: string; pendencyId: string } }>(
      "/processes/:id/pendencies/:pendencyId/constraint-revision",
      async (request, reply) => {
        const { id, pendencyId } = request.params;
        if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
        if (!uuidPattern.test(pendencyId)) return reply.code(404).send({ error: "pendency_not_found" });
        const revision = constraintRevisionFrom(request.body);
        if (!revision) return reply.code(400).send({ error: "revision_required" });
        const result = await conflicts.reviseConstraint(id, pendencyId, revision);
        if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
        return { pendency: result.pendency };
      },
    );

    app.post<{ Params: { id: string; pendencyId: string } }>(
      "/processes/:id/pendencies/:pendencyId/resolution-question/attempts",
      async (request, reply) => {
        const { id, pendencyId } = request.params;
        if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
        if (!uuidPattern.test(pendencyId)) return reply.code(404).send({ error: "pendency_not_found" });
        const chosen = attemptCliFrom(request.body);
        if (!chosen.ok) return reply.code(400).send({ error: "invalid_cli" });
        const result = await conflicts.requestResolutionQuestion(id, pendencyId, chosen.cli);
        if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
        return reply.code(202).send({ resolutionQuestion: result.resolutionQuestion });
      },
    );

    app.post<{ Params: { id: string } }>("/processes/:id/option-proposals", async (request, reply) => {
      const { id } = request.params;
      if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
      const result = await options.requestProposal(id);
      if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
      return reply.code(202).send({ optionProposal: result.optionProposal });
    });

    app.post<{ Params: { id: string; proposalId: string } }>(
      "/processes/:id/option-proposals/:proposalId/attempts",
      async (request, reply) => {
        const { id, proposalId } = request.params;
        if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
        if (!uuidPattern.test(proposalId)) return reply.code(404).send({ error: "option_proposal_not_found" });
        const chosen = attemptCliFrom(request.body);
        if (!chosen.ok) return reply.code(400).send({ error: "invalid_cli" });
        const result = await options.newProposalAttempt(id, proposalId, chosen.cli);
        if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
        return reply.code(202).send({ optionProposal: result.optionProposal });
      },
    );

    app.post<{ Params: { id: string } }>("/processes/:id/options", async (request, reply) => {
      const { id } = request.params;
      if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
      const option = userOptionFrom(request.body);
      if (!option) return reply.code(400).send({ error: "statement_required" });
      const result = await options.add(id, option);
      if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
      return reply.code(201).send({ option: result.option });
    });

    app.post<{ Params: { id: string; optionId: string } }>("/processes/:id/options/:optionId/acceptance", async (request, reply) => {
      const { id, optionId } = request.params;
      if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
      if (!uuidPattern.test(optionId)) return reply.code(404).send({ error: "option_not_found" });
      const edited = editedOptionFrom(request.body);
      if (!edited.ok) return reply.code(400).send({ error: "statement_required" });
      const result = await options.accept(id, optionId, edited.edited);
      if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
      return { option: result.option };
    });

    app.post<{ Params: { id: string; optionId: string } }>("/processes/:id/options/:optionId/discard", async (request, reply) => {
      const { id, optionId } = request.params;
      if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
      if (!uuidPattern.test(optionId)) return reply.code(404).send({ error: "option_not_found" });
      const result = await options.discard(id, optionId);
      if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
      return { option: result.option };
    });

    // Pares de Opções aceitas e Restrições em vigor que ficaram sem verificação (ela se perdeu): forma-os
    // e pede a Avaliação ao avaliador.
    app.post<{ Params: { id: string } }>("/processes/:id/option-checks", async (request, reply) => {
      const { id } = request.params;
      const process = uuidPattern.test(id) ? await findProcess(db, id) : undefined;
      if (!process) return reply.code(404).send({ error: "process_not_found" });
      if (process.status !== "open") return reply.code(409).send({ error: "process_not_open" });
      await options.assessMissing(id);
      return reply.code(201).send({ optionChecks: await optionChecksOf(db, id) });
    });

    app.post<{ Params: { id: string; checkId: string } }>(
      "/processes/:id/option-checks/:checkId/option-assessments",
      async (request, reply) => {
        const { id, checkId } = request.params;
        if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
        if (!uuidPattern.test(checkId)) return reply.code(404).send({ error: "option_check_not_found" });
        const result = await options.retry(id, checkId);
        if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
        return reply.code(201).send({ optionCheck: result.optionCheck });
      },
    );

    app.post<{ Params: { id: string; checkId: string } }>("/processes/:id/option-checks/:checkId/decision", async (request, reply) => {
      const { id, checkId } = request.params;
      if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
      if (!uuidPattern.test(checkId)) return reply.code(404).send({ error: "option_check_not_found" });
      const decision = optionDecisionFrom(request.body);
      if (!decision) return reply.code(400).send({ error: "decision_required" });
      const result = await options.decide(id, checkId, decision);
      if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
      return reply.code(201).send({ optionCheck: result.optionCheck });
    });

    app.post<{ Params: { id: string; optionId: string } }>("/processes/:id/options/:optionId/comparisons", async (request, reply) => {
      const { id, optionId } = request.params;
      if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
      if (!uuidPattern.test(optionId)) return reply.code(404).send({ error: "option_not_found" });
      const record = comparisonFrom(request.body);
      if (!record) return reply.code(400).send({ error: "comparison_required" });
      const result = await comparisonMatrix.record(id, optionId, record);
      if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
      return reply.code(201).send({ comparison: result.comparison });
    });

    app.post<{ Params: { id: string } }>("/processes/:id/recommendations", async (request, reply) => {
      const { id } = request.params;
      if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
      const result = await recommendations.request(id);
      if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
      return reply.code(202).send({ recommendation: result.recommendation });
    });

    app.post<{ Params: { id: string; recommendationId: string } }>(
      "/processes/:id/recommendations/:recommendationId/attempts",
      async (request, reply) => {
        const { id, recommendationId } = request.params;
        if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
        if (!uuidPattern.test(recommendationId)) return reply.code(404).send({ error: "recommendation_not_found" });
        const chosen = attemptCliFrom(request.body);
        if (!chosen.ok) return reply.code(400).send({ error: "invalid_cli" });
        const result = await recommendations.newAttempt(id, recommendationId, chosen.cli);
        if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
        return reply.code(202).send({ recommendation: result.recommendation });
      },
    );

    app.post<{ Params: { id: string } }>("/processes/:id/chosen-options", async (request, reply) => {
      const { id } = request.params;
      if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
      const choice = choiceFrom(request.body);
      if (!choice) return reply.code(400).send({ error: "choice_required" });
      const result = await chosenOptions.choose(id, choice);
      if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
      return reply.code(201).send({ chosenOption: result.chosenOption });
    });

    // Elementos sem uma Avaliação de compatibilidade que valha sobre a Escolha em vigor (nenhuma, falha
    // ou de uma Escolha anterior): pede ao avaliador.
    app.post<{ Params: { id: string } }>("/processes/:id/execution-plan/assessments", async (request, reply) => {
      const { id } = request.params;
      if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
      const result = await executionPlan.assessOpen(id);
      if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
      return reply.code(201).send({ executionPlan: result.executionPlan });
    });

    app.post<{ Params: { id: string; element: string } }>("/processes/:id/execution-plan/:element", async (request, reply) => {
      const { id, element } = request.params;
      if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
      if (!planElementPattern.test(element)) return reply.code(404).send({ error: "plan_element_not_found" });
      const text = planElementTextFrom(request.body);
      if (text === undefined) return reply.code(400).send({ error: "plan_element_required" });
      const result = await executionPlan.record(id, element, text);
      if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
      return reply.code(201).send({ executionPlan: result.executionPlan });
    });

    app.post<{ Params: { id: string; element: string } }>("/processes/:id/execution-plan/:element/decision", async (request, reply) => {
      const { id, element } = request.params;
      if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
      if (!planElementPattern.test(element)) return reply.code(404).send({ error: "plan_element_not_found" });
      const decision = planDecisionFrom(request.body);
      if (!decision) return reply.code(400).send({ error: "decision_required" });
      const result = await executionPlan.keep(id, element, decision);
      if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
      return reply.code(201).send({ executionPlan: result.executionPlan });
    });

    // A Revisão final: o relatório como ficaria congelado agora, o que impede a Finalização e a
    // impressão digital que ela precisa trazer.
    app.get<{ Params: { id: string } }>("/processes/:id/final-review", async (request, reply) => {
      const { id } = request.params;
      if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
      const result = await finalization.review(id);
      if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
      return { finalReview: result.finalReview };
    });

    app.post<{ Params: { id: string } }>("/processes/:id/finalization", async (request, reply) => {
      const { id } = request.params;
      if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
      const fingerprint = fingerprintFrom(request.body);
      if (fingerprint === undefined) return reply.code(400).send({ error: "fingerprint_required" });
      const result = await finalization.finalize(id, fingerprint);
      if (!result.ok) {
        // Com o erro, o que o explica: as Pendências que bloqueiam.
        const { ok: _, ...body } = result;
        return reply.code(errorStatus[result.error]).send(body);
      }
      return reply.code(201).send({ finalization: result.finalization });
    });

    app.get<{ Params: { id: string } }>("/processes/:id/finalization", async (request, reply) => {
      const { id } = request.params;
      if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
      const result = await finalization.find(id);
      if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
      return { finalization: result.finalization };
    });

    // O relatório congelado em Markdown ou PDF: só lê a Finalização gravada, sem chamar a IA nem o avaliador.
    // Uma falha ao gerar o arquivo não muda nada, e o arquivo pode ser pedido de novo.
    for (const { extension, contentType, render } of reportExports) {
      app.get<{ Params: { id: string } }>(`/processes/:id/report.${extension}`, async (request, reply) => {
        const { id } = request.params;
        if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
        const result = await finalization.find(id);
        if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
        const file = await render(reportDocument(result.finalization));
        return reply
          .type(contentType)
          .header("content-disposition", `attachment; filename="relatorio-${id.slice(0, 8)}.${extension}"`)
          .send(file);
      });
    }

    // A Reconsideração de um Processo finalizado: um Processo novo, aberto, com a cópia do que a origem
    // registrou. A origem continua como foi finalizada.
    app.post<{ Params: { id: string } }>("/processes/:id/reconsiderations", async (request, reply) => {
      const { id } = request.params;
      if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
      const result = await reconsiderations.create(id);
      if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
      return reply.code(201).send({ process: await processDetailOf(db, result.processId) });
    });

    // O Desdobramento de um Processo finalizado: um Processo novo, para o problema novo, com as respostas
    // escolhidas da origem como Respostas herdadas. A origem continua como foi finalizada.
    app.post<{ Params: { id: string } }>("/processes/:id/spinoffs", async (request, reply) => {
      const { id } = request.params;
      if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
      const body = spinoffRequestFrom(request.body);
      if (!body.ok) return reply.code(400).send({ error: body.error });
      const result = await spinoffs.create(id, body.request);
      if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
      return reply.code(201).send({ process: await processDetailOf(db, result.processId) });
    });

    for (const kind of itemKinds) {
      const path = itemPaths[kind];
      app.post<{ Params: { id: string } }>(`/processes/:id/${path}`, async (request, reply) => {
        const { id } = request.params;
        if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
        const item = itemStatementFrom(request.body);
        if (!item) return reply.code(400).send({ error: "statement_required" });
        const result = await constraintsAndPreferences.register(id, kind, item);
        if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
        return reply.code(201).send({ [kind]: result.item });
      });

      if (kind === "constraint") {
        app.post<{ Params: { id: string; itemId: string } }>(`/processes/:id/${path}/:itemId/revision`, async (request, reply) => {
          const { id, itemId } = request.params;
          if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
          if (!uuidPattern.test(itemId)) return reply.code(404).send({ error: "constraint_not_found" });
          const revision = revisionRequestFrom(request.body);
          if (!revision) return reply.code(400).send({ error: "revision_required" });
          const result = await constraintsAndPreferences.revise(id, itemId, revision);
          if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
          return reply.code(201).send({ constraintRevision: result.revision });
        });
      }

      app.post<{ Params: { id: string; itemId: string } }>(`/processes/:id/${path}/:itemId/withdrawal`, async (request, reply) => {
        const { id, itemId } = request.params;
        if (!uuidPattern.test(id)) return reply.code(404).send({ error: "process_not_found" });
        if (!uuidPattern.test(itemId)) return reply.code(404).send({ error: `${kind}_not_found` });
        const result = await constraintsAndPreferences.withdraw(id, kind, itemId);
        if (!result.ok) return reply.code(errorStatus[result.error]).send({ error: result.error });
        return { [kind]: result.item };
      });
    }
  };
