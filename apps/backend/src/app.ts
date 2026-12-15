import Fastify, { type FastifyInstance } from "fastify";
import type { Db } from "./db/database.ts";
import { refuseForeignRequests } from "./local-requests.ts";
import { AiRequestRunner } from "./modules/ai/ai-requests.ts";
import type { Assistant } from "./modules/ai/assistant.ts";
import type { Assessor, AssessorId } from "./modules/assessments/assessor.ts";
import { stageAssessments } from "./modules/assessments/stage-assessments.ts";
import { answers } from "./modules/process/answers.ts";
import { blocks } from "./modules/process/blocks.ts";
import { chosenOptions } from "./modules/process/chosen-options.ts";
import { comparisonMatrix } from "./modules/process/comparison-matrix.ts";
import { conflicts as conflictsModule } from "./modules/process/conflicts.ts";
import { constraintReassessments as constraintReassessmentsModule } from "./modules/process/constraint-reassessments.ts";
import { constraintsAndPreferences } from "./modules/process/constraints-and-preferences.ts";
import { executionPlan } from "./modules/process/execution-plan.ts";
import { reconsiderations, spinoffs } from "./modules/process/derivations.ts";
import { finalization } from "./modules/process/finalization.ts";
import { options as optionsModule } from "./modules/process/options.ts";
import { pendencies } from "./modules/process/pendencies.ts";
import { problemStatements } from "./modules/process/problem-statement.ts";
import { reassessments as reassessmentsModule } from "./modules/process/reassessments.ts";
import { recommendations } from "./modules/process/recommendations.ts";
import { processRoutes } from "./modules/process/routes.ts";
import { stageConfirmations } from "./modules/process/stage-confirmations.ts";
import { stagePointCoverage } from "./modules/process/stage-point-coverage.ts";
import { syntheses } from "./modules/process/syntheses.ts";
import { assessorSettings } from "./modules/settings/assessor-settings.ts";
import { modelCatalogs } from "./modules/settings/model-catalogs.ts";
import { settingsRoutes } from "./modules/settings/routes.ts";
import { settings as settingsModule } from "./modules/settings/settings.ts";

export interface AppDependencies {
  db: Db;
  assistant: Assistant;
  assessors: Record<AssessorId, Assessor>;
  // Modelo usado nas novas solicitações à IA enquanto o usuário não escolhe outro.
  defaultAiModel: string;
}

export function buildApp({ db, assistant, assessors, defaultAiModel }: AppDependencies, options: { logger?: boolean } = {}): FastifyInstance {
  const app = Fastify({ logger: options.logger ?? false });
  const runner = new AiRequestRunner(db, app.log);
  const settings = settingsModule({ db, assistant, defaultAiModel });
  const assessor = assessorSettings({ db, assessors });
  const activeAssessor = assessor.active;
  const constraintReassessments = constraintReassessmentsModule({ db, activeAssessor, log: app.log });
  const optionsOfProcess = optionsModule({ db, assistant, activeAssessor, runner, settings, log: app.log });
  // Uma Revisão de Restrição tem o impacto avaliado sobre as Confirmações de Etapa que a sustentavam, e
  // a Restrição que entra em vigor, avaliada contra as Opções aceitas.
  const afterConstraintRevision = async (processId: string) => {
    await constraintReassessments.assessOpen(processId);
    await optionsOfProcess.assessMissing(processId);
  };
  const conflicts = conflictsModule({
    db,
    activeAssessor,
    assistant,
    runner,
    settings,
    log: app.log,
    afterConstraintRevision,
  });
  // Respostas que passam a confirmadas têm o conflito com as já confirmadas avaliado: a Confirmação grava
  // a verificação, e a Avaliação dela é pedida depois do commit.
  const assessConflicts = (processId: string, checkId: string) => conflicts.assessRecorded(processId, checkId);
  const reassessments = reassessmentsModule({
    db,
    activeAssessor,
    log: app.log,
    assessConflicts,
    afterRevisionHeld: (processId) => constraintReassessments.assessOpen(processId),
  });

  // Ao subir, o que ficou em andamento de uma execução anterior não tem mais quem o receba.
  app.addHook("onReady", () => runner.interruptAbandoned());
  app.addHook("onClose", () => runner.shutdown());

  // Antes de qualquer rota: só o próprio computador chama a API.
  app.addHook("onRequest", refuseForeignRequests);

  app.register(
    async (api) => {
      api.get("/health", async () => ({ status: "ok" }));
      await api.register(
        processRoutes({
          db,
          problemStatements: problemStatements({ db, assistant, runner, settings }),
          blocks: blocks({ db, assistant, runner, settings }),
          answers: answers({ db, afterChange: (processId, questionId) => reassessments.assessChange(processId, questionId) }),
          syntheses: syntheses({ db, assistant, runner, settings, assessConflicts }),
          pendencies: pendencies({ db }),
          stagePointCoverage: stagePointCoverage({ db }),
          stageAssessments: stageAssessments({ db, activeAssessor }),
          stageConfirmations: stageConfirmations({ db }),
          constraintsAndPreferences: constraintsAndPreferences({ db, afterConstraintRevision }),
          reassessments,
          constraintReassessments,
          conflicts,
          options: optionsOfProcess,
          comparisonMatrix: comparisonMatrix({ db }),
          recommendations: recommendations({ db, assistant, runner, settings }),
          chosenOptions: chosenOptions({ db }),
          executionPlan: executionPlan({ db, activeAssessor, log: app.log }),
          finalization: finalization({ db }),
          reconsiderations: reconsiderations({ db }),
          spinoffs: spinoffs({ db }),
        }),
      );
      await api.register(settingsRoutes({ settings, assessor, modelCatalogs: modelCatalogs({ db, assistant }) }));
    },
    { prefix: "/api" },
  );

  return app;
}
