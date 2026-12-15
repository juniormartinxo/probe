import type { Db } from "../../db/database.ts";
import { clis, type Assistant, type Cli, type CliModel } from "../ai/assistant.ts";
import type { Attempt, AttemptStatus } from "../ai/ai-requests.ts";

// Catálogo de modelos de uma CLI: os que ela informou na última sincronização que deu certo.
export interface ModelCatalog {
  models: CliModel[];
  syncedAt: Date;
}

// null: a CLI ainda não foi sincronizada.
export type ModelCatalogs = Record<Cli, ModelCatalog | null>;

// Desfecho da sincronização de uma CLI e, se não concluiu, por quê; o catálogo anterior continua valendo.
export interface ModelSync extends Pick<Attempt, "cli" | "failureReason" | "message"> {
  status: Exclude<AttemptStatus, "running">;
}

export interface ModelCatalogsModule {
  find(): Promise<ModelCatalogs>;
  // Pergunta os modelos às quatro CLIs, ao mesmo tempo; a falha de uma não afeta as outras. Nenhuma
  // gera nada, mas só acontece por ação do usuário.
  sync(signal: AbortSignal): Promise<{ syncs: ModelSync[]; modelCatalogs: ModelCatalogs }>;
}

export function modelCatalogs({ db, assistant }: { db: Db; assistant: Assistant }): ModelCatalogsModule {
  async function find(): Promise<ModelCatalogs> {
    const rows = await db.selectFrom("modelCatalogs").selectAll().execute();
    const catalogOf = (cli: Cli): ModelCatalog | null => {
      const row = rows.find((candidate) => candidate.cli === cli);
      return row ? { models: row.models, syncedAt: row.syncedAt } : null;
    };
    return { claude: catalogOf("claude"), codex: catalogOf("codex"), grok: catalogOf("grok"), agy: catalogOf("agy") };
  }

  async function syncCli(cli: Cli, signal: AbortSignal): Promise<ModelSync> {
    const outcome = await assistant.listModels(cli, signal);
    const base = { cli, status: outcome.status, failureReason: null, message: null };
    switch (outcome.status) {
      case "completed": {
        const values = { models: JSON.stringify(outcome.result), syncedAt: new Date() };
        await db
          .insertInto("modelCatalogs")
          .values({ cli, ...values })
          .onConflict((oc) => oc.column("cli").doUpdateSet(values))
          .execute();
        return base;
      }
      case "failed":
        return { ...base, failureReason: outcome.reason, message: outcome.message };
      case "interrupted":
        return { ...base, message: outcome.message };
      case "timed_out":
      case "canceled":
        return base;
    }
  }

  return {
    find,
    async sync(signal) {
      const syncs = await Promise.all(clis.map((cli) => syncCli(cli, signal)));
      return { syncs, modelCatalogs: await find() };
    },
  };
}
