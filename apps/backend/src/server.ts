import { buildApp } from "./app.ts";
import { loadConfig } from "./config.ts";
import { createDatabase } from "./db/database.ts";
import { createExecutorAssistant } from "./modules/ai/executor-assistant.ts";
import { createClefAssessor } from "./modules/assessments/clef-assessor.ts";
import { createDecisionsAssessor, DECISIONS_ENDPOINT } from "./modules/assessments/decisions-assessor.ts";
import { createJevAssessor, JEV_ENDPOINT } from "./modules/assessments/jev-assessor.ts";

const config = loadConfig();
const db = createDatabase(config.databaseUrl);
const assistant = createExecutorAssistant({
  url: config.executorUrl,
  token: config.executorToken,
  deadlineMs: config.executorDeadlineMs,
});
const timeoutMs = config.assessorTimeoutMs;
const assessors = {
  jev: createJevAssessor({ ...config.jev, url: JEV_ENDPOINT, timeoutMs }),
  clef: createClefAssessor({ ...config.clef, timeoutMs }),
  decisions: createDecisionsAssessor({ ...config.decisions, url: DECISIONS_ENDPOINT, timeoutMs }),
};
const app = buildApp({ db, assistant, assessors, defaultAiModel: config.aiModel }, { logger: true });

async function shutdown(): Promise<void> {
  await app.close();
  await db.destroy();
}

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    shutdown().then(
      () => process.exit(0),
      (error: unknown) => {
        console.error(error);
        process.exit(1);
      },
    );
  });
}

await app.listen({ host: config.host, port: config.port });
