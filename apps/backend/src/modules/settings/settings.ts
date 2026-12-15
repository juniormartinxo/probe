import { randomUUID } from "node:crypto";
import type { Db } from "../../db/database.ts";
import type { Attempt, AttemptSettings, AttemptStatus } from "../ai/ai-requests.ts";
import { clis, isCli, type Assistant, type Cli } from "../ai/assistant.ts";

// Configurações não sensíveis, guardadas no banco. Segredos ficam no ambiente do backend e nunca
// fazem parte delas.
export interface Settings {
  // CLI usada nas novas solicitações à IA. Uma nova tentativa pode usar outra, por escolha do usuário.
  cli: Cli;
  // Modelo de cada CLI; null enquanto o usuário não escolheu um, e a CLI não pode ser usada.
  models: Record<Cli, string | null>;
}

export type SettingsError = "invalid_cli" | "invalid_model" | "model_required";

// Desfecho de um teste de conexão: a CLI e o modelo usados e, se não concluiu, por quê.
export interface ConnectionTest extends Pick<Attempt, "cli" | "model" | "failureReason" | "message" | "usage"> {
  status: Exclude<AttemptStatus, "running">;
}

export interface SettingsModule {
  // Dentro de uma transação, passe-a: a leitura fica nela.
  find(trx?: Db): Promise<Settings>;
  // CLI e modelo de uma tentativa que abre agora; as já abertas guardam os seus.
  // Sem `cli`, a CLI da configuração; com ela, a escolhida, se tiver modelo.
  forNewAttempt(
    trx: Db,
    cli?: Cli,
  ): Promise<{ ok: true; settings: AttemptSettings } | { ok: false; error: "cli_model_not_configured" }>;
  save(settings: { cli: unknown; models: unknown }): Promise<
    { ok: true; settings: Settings } | { ok: false; error: SettingsError }
  >;
  // Chamada paga à IA: só por ação explícita do usuário. Não pertence a nenhum Processo.
  testConnection(signal: AbortSignal): Promise<ConnectionTest>;
}

// O mesmo formato que o executor aceita: alias ("sonnet") ou nome completo ("claude-opus-5-5[1m]",
// "gpt-6-astra"), começando por letra ou dígito para nunca ser lido como opção da CLI.
const modelPattern = /^[A-Za-z0-9][A-Za-z0-9._:[\]-]{0,99}$/;

const isModel = (value: unknown): value is string => typeof value === "string" && modelPattern.test(value);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

// Um modelo válido ou nenhum para cada CLI.
function modelsFrom(value: unknown): Record<Cli, string | null> | undefined {
  if (!isRecord(value)) return undefined;
  const models = Object.fromEntries(clis.map((cli) => [cli, value[cli]]));
  return Object.values(models).every((model) => model === null || isModel(model))
    ? (models as Record<Cli, string | null>)
    : undefined;
}

export function settings(deps: { db: Db; assistant: Assistant; defaultAiModel: string }): SettingsModule {
  const { db, assistant, defaultAiModel } = deps;

  async function find(trx: Db = db): Promise<Settings> {
    const row = await trx.selectFrom("settings").selectAll().executeTakeFirst();
    if (!row) {
      return { cli: "claude", models: { claude: defaultAiModel, codex: null, grok: null, agy: null } };
    }
    return {
      cli: row.cli,
      models: { claude: row.claudeModel, codex: row.codexModel, grok: row.grokModel, agy: row.agyModel },
    };
  }

  return {
    find,

    async forNewAttempt(trx, chosen) {
      const { cli, models } = await find(trx);
      const attemptCli = chosen ?? cli;
      const model = models[attemptCli];
      if (model === null) return { ok: false, error: "cli_model_not_configured" };
      return { ok: true, settings: { cli: attemptCli, model } };
    },

    async save(requested) {
      const { cli } = requested;
      if (!isCli(cli)) return { ok: false, error: "invalid_cli" };
      const models = modelsFrom(requested.models);
      if (!models) return { ok: false, error: "invalid_model" };
      // A CLI das novas solicitações precisa de um modelo; as outras podem ficar sem.
      if (models[cli] === null) return { ok: false, error: "model_required" };
      const values = {
        cli,
        claudeModel: models.claude,
        codexModel: models.codex,
        grokModel: models.grok,
        agyModel: models.agy,
      };
      await db
        .insertInto("settings")
        .values(values)
        .onConflict((oc) => oc.column("id").doUpdateSet({ ...values, updatedAt: new Date() }))
        .execute();
      return { ok: true, settings: await find() };
    },

    async testConnection(signal) {
      const { cli, models } = await find();
      // A configuração gravada sempre tem modelo para a CLI escolhida.
      const model = models[cli]!;
      const outcome = await assistant.testConnection({ id: `connection-test-${randomUUID()}`, cli, model, signal });
      const base = { cli, model, failureReason: null, message: null, usage: null };
      switch (outcome.status) {
        case "completed":
          return { ...base, status: outcome.status, usage: outcome.usage };
        case "failed":
          return { ...base, status: outcome.status, failureReason: outcome.reason, message: outcome.message, usage: outcome.usage };
        case "interrupted":
          return { ...base, status: outcome.status, message: outcome.message };
        case "timed_out":
        case "canceled":
          return { ...base, status: outcome.status };
      }
    },
  };
}
