import type { Db } from "../../db/database.ts";
import { listAiRequests, type AiRequestRunner, type Attempt, type AttemptStatus, type OnCompleted } from "../ai/ai-requests.ts";
import type {
  AmbiguousAnswer,
  AnswerType,
  Assistant,
  AssistantOutcome,
  AttemptContext,
  BlockInput,
  Cli,
  GeneratedBlock,
  GeneratedSynthesis,
} from "../ai/assistant.ts";
import type { SettingsModule } from "../settings/settings.ts";
import { answersOf, type AnswerDraft, type Answer } from "./answers.ts";
import { choiceInForceOf } from "./chosen-options.ts";
import { blockPointsOf, stagePointsWithCoverage } from "./execution-plan.ts";
import { stagePointStates, type StagePointState } from "./stage-point-coverage.ts";
import { statementsInForceOf } from "./constraints-and-preferences.ts";
import { knownOptionOf, optionsOf } from "./options.ts";
import { confirmedStagesOf } from "./stage-readiness.ts";
import { askedQuestionOf, currentVersionsOf, stageQuestions } from "./stage-questions.ts";
import { namedStagePoint, type StagePoint } from "./stage-points.ts";
import { stages, type Stage } from "./stage.ts";
import { synthesesOf, synthesisCorrectionsOf, synthesisInForce, type BlockSynthesisState } from "./syntheses.ts";

// Solicitação à IA de um Bloco de Perguntas; `blockId` é o Bloco que a tentativa concluída gerou.
export interface BlockRequest {
  id: string;
  // A Etapa em que o Bloco foi pedido. A solicitação é dela: confirmada a Etapa, fica como terminou.
  stage: Stage;
  status: AttemptStatus;
  blockId: string | null;
  attempts: Attempt[];
}

// Pergunta como foi apresentada, com a resposta e o rascunho do usuário.
export interface Question {
  id: string;
  wording: string;
  subject: string;
  contextRelation: string;
  rationale: string | null;
  stagePoints: Pick<StagePoint, "key" | "name">[];
  // A Pergunta original, quando esta é uma reformulação dela.
  reformulates: { questionId: string; blockNumber: number; number: number; wording: string } | null;
  answerType: AnswerType;
  choices: string[];
  answer: Answer | null;
  draft: AnswerDraft | null;
  // O usuário registrou que não sabe a informação (há uma Pendência aberta).
  unknown: boolean;
}

export interface Block extends BlockSynthesisState {
  id: string;
  number: number;
  stage: Stage;
  // Bloco de Respostas herdadas: cópias das Perguntas e respostas que o usuário escolheu herdar da
  // origem num Desdobramento, provisórias até a Confirmação da síntese dele. Não veio da IA.
  inherited: boolean;
  createdAt: Date;
  questions: Question[];
}

export interface StageWork {
  // Pontos da Etapa atual, cada um aberto, coberto, inaplicável ou, o da Escolha e os do Plano de
  // execução, cobertos por eles.
  stagePoints: StagePointState[];
  // Os Pontos da Etapa atual que os Blocos ainda servem: os abertos e, em E, os sem elemento do plano.
  openStagePoints: StagePoint[];
  blockRequests: BlockRequest[];
  blocks: Block[];
}

export type BlocksClosed = "process_not_found" | "process_not_open";

export type BlockRequestError =
  | BlocksClosed
  | "problem_statement_not_confirmed"
  | "block_already_requested"
  | "synthesis_not_confirmed"
  | "no_open_stage_points"
  | "cli_model_not_configured";

export type NewBlockAttemptError =
  | BlocksClosed
  | "block_request_not_found"
  | "attempt_in_progress"
  | "block_generated"
  | "stage_not_current"
  | "no_open_stage_points"
  | "cli_model_not_configured";

export interface Blocks {
  // Pede à IA um Bloco novo para os Pontos abertos da Etapa atual, depois de confirmada a síntese de
  // cada Bloco anterior da Etapa.
  request(processId: string): Promise<{ ok: true; blockRequest: BlockRequest } | { ok: false; error: BlockRequestError }>;
  // Nova tentativa da mesma solicitação, depois de uma tentativa que não trouxe Bloco, enquanto a Etapa
  // dela é a atual e tem Ponto aberto. Sem `cli`, com a CLI da tentativa anterior; com ela, com a que
  // o usuário escolheu.
  newAttempt(
    processId: string,
    blockRequestId: string,
    cli?: Cli,
  ): Promise<{ ok: true; blockRequest: BlockRequest } | { ok: false; error: NewBlockAttemptError }>;
  find(process: { id: string; currentStage: Stage; stagePointsVersion: number }): Promise<StageWork>;
}

const OPERATION = "generate_block";

interface PreparedBlock {
  input: BlockInput;
  // As Versões de resposta que o pedido envia à IA.
  usedVersionIds: string[];
  // Referência ("1.2") de cada Pergunta já feita na Etapa, para ligar as reformulações.
  questionIdsByRef: Map<string, string>;
  // Blocos da Etapa ainda sem síntese confirmada.
  unsynthesized: number;
}

// Trava o Processo para a transação e monta o que a IA recebe para gerar o Bloco: os Pontos ainda
// abertos e o que já foi perguntado, respondido e sintetizado na Etapa. `prepared` é null enquanto o
// enunciado do problema não foi confirmado.
async function lockOpenProcess(
  trx: Db,
  processId: string,
): Promise<{ ok: true; prepared: PreparedBlock | null } | { ok: false; error: BlocksClosed }> {
  const process = await trx
    .selectFrom("processes")
    .select(["id", "status", "currentStage", "stagePointsVersion", "originalDescription"])
    .where("id", "=", processId)
    .forUpdate()
    .executeTakeFirst();
  if (!process) return { ok: false, error: "process_not_found" };
  if (process.status !== "open") return { ok: false, error: "process_not_open" };
  const confirmed = await trx
    .selectFrom("problemStatements")
    .select("statement")
    .where("processId", "=", processId)
    .executeTakeFirst();
  if (!confirmed) return { ok: true, prepared: null };
  const stage = process.currentStage;
  const questions = await stageQuestions(trx, processId, stage);
  const syntheses = await trx
    .selectFrom("blocks")
    .leftJoin("blockSyntheses", "blockSyntheses.blockId", "blocks.id")
    .leftJoin("aiRequestAttempts", "aiRequestAttempts.id", "blockSyntheses.proposalId")
    .select(["blocks.id", "blocks.number", "blockSyntheses.synthesis", "aiRequestAttempts.result"])
    .where("blocks.processId", "=", processId)
    .where("blocks.stage", "=", stage)
    .orderBy("blocks.number")
    .execute();
  const confirmedSyntheses = syntheses.filter((row) => row.synthesis !== null);
  const corrections = await synthesisCorrectionsOf(
    trx,
    confirmedSyntheses.map((row) => row.id),
  );
  const openStagePoints = await blockPointsOf(trx, process, stage, await stagePointStates(trx, process, stage));
  const open = new Set(openStagePoints.map((point) => point.key));
  // Uma resposta ambígua só é oferecida para reformular enquanto não ganhou reformulação e ainda
  // serve a algum Ponto aberto: a reformulação também precisa servir a um Ponto aberto.
  const reformulated = new Set(questions.flatMap((question) => question.reformulatesQuestionId ?? []));
  const ambiguousAnswers: AmbiguousAnswer[] = confirmedSyntheses
    // O resultado foi validado como GeneratedSynthesis antes de a tentativa ser gravada.
    .flatMap((row) => (row.result as GeneratedSynthesis).ambiguousAnswers)
    .filter((item) => {
      const question = questions.find((asked) => asked.ref === item.question);
      return (
        question !== undefined &&
        !reformulated.has(question.id) &&
        question.stagePoints.some((key) => open.has(key))
      );
    });
  return {
    ok: true,
    prepared: {
      input: {
        stage,
        originalDescription: process.originalDescription,
        problemStatement: confirmed.statement,
        confirmedStages: await confirmedStagesOf(trx, processId, stage),
        ...(await statementsInForceOf(trx, processId)),
        openStagePoints,
        askedQuestions: questions.map(askedQuestionOf),
        confirmedSyntheses: confirmedSyntheses.map((row) =>
          synthesisInForce({ synthesis: row.synthesis!, corrections: corrections.get(row.id)! }),
        ),
        ambiguousAnswers,
        options: (await optionsOf(trx, process))
          .filter((option) => option.status === "accepted")
          .map(knownOptionOf),
        chosenOption: stage === "E" ? ((await choiceInForceOf(trx, processId))?.choice ?? null) : null,
      },
      usedVersionIds: currentVersionsOf(questions),
      questionIdsByRef: new Map(questions.map((question) => [question.ref, question.id])),
      unsynthesized: syntheses.length - confirmedSyntheses.length,
    },
  };
}

// Grava o Bloco que a tentativa concluída trouxe, na ordem em que a IA formulou as Perguntas, com
// cada reformulação ligada à Pergunta original, enquanto a Etapa para a qual foi pedido é a atual.
const saveBlock =
  (processId: string, stage: Stage, questionIdsByRef: Map<string, string>): OnCompleted<GeneratedBlock> =>
  async (trx, attemptId, { questions }) => {
    // Trava o Processo, como a Confirmação da Etapa, que espera a tentativa em andamento: um Bloco
    // nunca entra numa Etapa que já não é a atual. Se ela mudou mesmo assim, nada é gravado e a
    // tentativa termina interrompida, nunca concluída sem Bloco.
    const process = await trx.selectFrom("processes").select("currentStage").where("id", "=", processId).forUpdate().executeTakeFirstOrThrow();
    if (process.currentStage !== stage) {
      throw new Error(`O Bloco foi pedido para a Etapa ${stage}, que já não é a atual (${process.currentStage}).`);
    }
    const previous = await trx
      .selectFrom("blocks")
      .select((eb) => eb.fn.max("number").as("number"))
      .where("processId", "=", processId)
      .executeTakeFirst();
    const block = await trx
      .insertInto("blocks")
      .values({ processId, number: (previous?.number ?? 0) + 1, stage, attemptId })
      .returning("id")
      .executeTakeFirstOrThrow();
    await trx
      .insertInto("questions")
      .values(
        questions.map(({ reformulates, ...question }, position) => ({
          blockId: block.id,
          position,
          ...question,
          reformulatesQuestionId: reformulates === null ? null : questionIdsByRef.get(reformulates)!,
        })),
      )
      .execute();
  };

// A Etapa de cada solicitação de Bloco do Processo: a que era a atual quando a tentativa mais recente
// abriu. As Etapas são confirmadas em ordem, e tentativa e Confirmação gravam o instante do comando com
// o Processo travado: quantas Confirmações vieram antes da tentativa diz em que Etapa ela abriu. A
// comparação fica no banco, que guarda os instantes com mais precisão do que um Date.
async function requestStagesOf(db: Db, processId: string): Promise<Map<string, Stage>> {
  const rows = await db
    .selectFrom("aiRequests")
    .select((eb) => [
      "aiRequests.id",
      eb
        .selectFrom("stageConfirmations")
        .select((confirmed) => confirmed.fn.countAll<string>().as("count"))
        .where("stageConfirmations.processId", "=", processId)
        .where(
          "stageConfirmations.confirmedAt",
          "<",
          eb
            .selectFrom("aiRequestAttempts")
            .select((attempt) => attempt.fn.max("aiRequestAttempts.startedAt").as("startedAt"))
            .whereRef("aiRequestAttempts.aiRequestId", "=", "aiRequests.id"),
        )
        .as("confirmedStages"),
    ])
    .where("aiRequests.processId", "=", processId)
    .where("aiRequests.operation", "=", OPERATION)
    .execute();
  // E, a última, continua a atual depois de confirmada.
  return new Map(rows.map((row) => [row.id, stages[Math.min(Number(row.confirmedStages), stages.length - 1)]!]));
}

// As solicitações de Bloco do Processo, cada uma com a Etapa em que foi pedida e o Bloco que trouxe,
// se trouxe.
async function blockRequestsOf(db: Db, processId: string): Promise<BlockRequest[]> {
  const requests = await listAiRequests<GeneratedBlock>(db, processId, OPERATION);
  const requestStages = await requestStagesOf(db, processId);
  const generated = await db
    .selectFrom("blocks")
    .select(["id", "attemptId"])
    .where("processId", "=", processId)
    .execute();
  return requests.map(({ id, status, attempts, result }) => ({
    id,
    stage: requestStages.get(id)!,
    status,
    blockId: generated.find((block) => block.attemptId === result?.attemptId)?.id ?? null,
    attempts,
  }));
}

// Se a IA está gerando um Bloco do Processo. A Confirmação da Etapa espera a tentativa terminar: o
// Bloco que ela trouxer é da Etapa em que foi pedido.
export async function blockAttemptInProgress(db: Db, processId: string): Promise<boolean> {
  return (await listAiRequests(db, processId, OPERATION)).some((request) => request.status === "running");
}

// O trabalho da Etapa atual, como o frontend o retoma: os Pontos, as solicitações de Bloco e os
// Blocos de todas as Etapas, com as Perguntas, as respostas, os rascunhos e as sínteses.
export async function stageWorkOf(db: Db, process: { id: string; currentStage: Stage; stagePointsVersion: number }): Promise<StageWork> {
  // As solicitações antes dos Blocos: o Bloco é gravado na mesma transação que conclui a
  // tentativa, então uma solicitação lida como concluída já tem o seu Bloco na leitura seguinte.
  const blockRequests = await blockRequestsOf(db, process.id);
  const blockRows = await db
    .selectFrom("blocks")
    .select(["id", "number", "stage", "attemptId", "createdAt"])
    .where("processId", "=", process.id)
    .orderBy("number")
    .execute();
  const questionRows = blockRows.length
    ? await db
        .selectFrom("questions")
        .select([
          "id",
          "blockId",
          "position",
          "wording",
          "subject",
          "contextRelation",
          "rationale",
          "stagePoints",
          "reformulatesQuestionId",
          "answerType",
          "choices",
        ])
        .where(
          "blockId",
          "in",
          blockRows.map((block) => block.id),
        )
        .orderBy("position")
        .execute()
    : [];
  const questionIds = questionRows.map((question) => question.id);
  const answers = await answersOf(db, questionIds);
  const unknown = questionIds.length
    ? await db
        .selectFrom("pendencies")
        .select("questionId")
        .where("questionId", "in", questionIds)
        .where("reason", "=", "unknown_information")
        .where("resolvedAt", "is", null)
        .execute()
    : [];
  const syntheses = await synthesesOf(db, process, blockRows);
  const stagePoints = await stagePointsWithCoverage(db, process, process.currentStage);
  const reformulated = (id: string | null): Question["reformulates"] => {
    const original = id === null ? undefined : questionRows.find((question) => question.id === id);
    if (!original) return null;
    const block = blockRows.find((item) => item.id === original.blockId)!;
    return { questionId: original.id, blockNumber: block.number, number: original.position + 1, wording: original.wording };
  };
  return {
    stagePoints,
    openStagePoints: await blockPointsOf(db, process, process.currentStage, stagePoints),
    blockRequests,
    blocks: blockRows.map(({ attemptId, ...block }) => ({
      ...block,
      inherited: attemptId === null,
      questions: questionRows
        .filter((question) => question.blockId === block.id)
        .map(({ blockId: _blockId, position: _position, stagePoints: keys, reformulatesQuestionId, ...question }) => ({
          ...question,
          stagePoints: keys.map((key) => namedStagePoint(process.stagePointsVersion, block.stage, key)),
          reformulates: reformulated(reformulatesQuestionId),
          ...answers.get(question.id)!,
          unknown: unknown.some((pendency) => pendency.questionId === question.id),
        })),
      ...syntheses.get(block.id)!,
    })),
  };
}

export function blocks(deps: { db: Db; assistant: Assistant; runner: AiRequestRunner; settings: SettingsModule }): Blocks {
  const { db, assistant, runner, settings } = deps;

  // Os Pontos são da aplicação, não da IA (ADR 0002): um Bloco com Pergunta que sirva a um Ponto
  // fora dos abertos, ou que reformule uma Pergunta que não foi feita, é recusado, qualquer que seja a
  // implementação do Assistant.
  async function generateBlock(input: BlockInput, context: AttemptContext): Promise<AssistantOutcome<GeneratedBlock>> {
    const outcome = await assistant.generateBlock(input, context);
    if (outcome.status !== "completed") return outcome;
    const failed = (message: string): AssistantOutcome<GeneratedBlock> => ({
      status: "failed",
      reason: "invalid_output",
      message,
      usage: outcome.usage,
    });
    const open = new Set(input.openStagePoints.map((point) => point.key));
    const outside = outcome.result.questions.flatMap((question) => question.stagePoints).filter((key) => !open.has(key));
    if (outside.length > 0) return failed(`A IA indicou Pontos da etapa que não estão em aberto: ${outside.join(", ")}.`);
    const asked = new Set(input.askedQuestions.map((question) => question.ref));
    const unknown = outcome.result.questions.flatMap(({ reformulates }) =>
      reformulates !== null && !asked.has(reformulates) ? [reformulates] : [],
    );
    if (unknown.length > 0) return failed(`A IA reformulou Perguntas que não foram feitas: ${unknown.join(", ")}.`);
    return outcome;
  }

  // Abre uma tentativa, com o Processo travado até a transação terminar, e só depois de gravá-la
  // dispara a geração. `prepare` diz a que solicitação ela pertence, ou por que não pode abrir.
  async function startAttempt<E extends string>(
    processId: string,
    prepare: (
      trx: Db,
      prepared: PreparedBlock | null,
    ) => Promise<{ ok: true; aiRequestId: string; prepared: PreparedBlock; cli?: Cli } | { ok: false; error: E }>,
  ): Promise<{ ok: true; blockRequest: BlockRequest } | { ok: false; error: E | BlocksClosed | "cli_model_not_configured" }> {
    const opened = await db.transaction().execute(async (trx) => {
      const process = await lockOpenProcess(trx, processId);
      if (!process.ok) return process;
      const ready = await prepare(trx, process.prepared);
      if (!ready.ok) return ready;
      const attemptSettings = await settings.forNewAttempt(trx, ready.cli);
      if (!attemptSettings.ok) return attemptSettings;
      const attempt = await runner.openAttempt(trx, ready.aiRequestId, attemptSettings.settings, ready.prepared.usedVersionIds);
      return { ok: true, attempt, aiRequestId: ready.aiRequestId, prepared: ready.prepared } as const;
    });
    if (!opened.ok) return opened;
    const { attempt, aiRequestId, prepared } = opened;
    const { input } = prepared;
    try {
      // Lido antes de disparar a geração: a resposta mostra a tentativa recém-aberta.
      const blockRequest = (await blockRequestsOf(db, processId)).find((request) => request.id === aiRequestId)!;
      return { ok: true, blockRequest };
    } finally {
      // Aberta, a tentativa sempre segue, mesmo que a leitura falhe: nunca fica "running" à toa.
      runner.run(
        attempt,
        (context) => generateBlock(input, context),
        saveBlock(processId, input.stage, prepared.questionIdsByRef),
      );
    }
  }

  return {
    async request(processId) {
      return startAttempt(processId, async (trx, prepared) => {
        if (!prepared) return { ok: false, error: "problem_statement_not_confirmed" } as const;
        // Uma solicitação da Etapa que ainda não trouxe Bloco segue com novas tentativas, não com outra
        // solicitação. A que ficou sem Bloco numa Etapa já confirmada não segura as Perguntas desta.
        const requests = await blockRequestsOf(trx, processId);
        if (requests.some((request) => request.stage === prepared.input.stage && request.status !== "completed")) {
          return { ok: false, error: "block_already_requested" } as const;
        }
        // Perguntas novas só depois de o usuário confirmar o que o Bloco anterior entendeu.
        if (prepared.unsynthesized > 0) return { ok: false, error: "synthesis_not_confirmed" } as const;
        if (prepared.input.openStagePoints.length === 0) return { ok: false, error: "no_open_stage_points" } as const;
        const request = await trx
          .insertInto("aiRequests")
          .values({ processId, operation: OPERATION })
          .returning("id")
          .executeTakeFirstOrThrow();
        return { ok: true, aiRequestId: request.id, prepared } as const;
      });
    },

    async newAttempt(processId, blockRequestId, cli) {
      return startAttempt(processId, async (trx, prepared) => {
        const request = (await blockRequestsOf(trx, processId)).find(({ id }) => id === blockRequestId);
        // Uma solicitação de Bloco só existe depois da Confirmação do enunciado: sem ela, não há o que tentar.
        if (!request || !prepared) return { ok: false, error: "block_request_not_found" } as const;
        if (request.status === "running") return { ok: false, error: "attempt_in_progress" } as const;
        if (request.status === "completed") return { ok: false, error: "block_generated" } as const;
        // A solicitação é da Etapa em que foi pedida: uma tentativa agora geraria um Bloco de outra Etapa.
        if (request.stage !== prepared.input.stage) return { ok: false, error: "stage_not_current" } as const;
        // Toda Pergunta serve a um Ponto aberto: sem nenhum, a IA seria chamada para um Bloco recusado.
        if (prepared.input.openStagePoints.length === 0) return { ok: false, error: "no_open_stage_points" } as const;
        return { ok: true, aiRequestId: request.id, prepared, cli: cli ?? request.attempts.at(-1)!.cli } as const;
      });
    },

    find(process) {
      return stageWorkOf(db, process);
    },
  };
}
