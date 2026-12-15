import type { Db } from "../../db/database.ts";
import {
  assessorIds,
  failureOnThrow,
  isAssessorId,
  type ActiveAssessor,
  type Assessor,
  type AssessorFailureReason,
  type AssessorId,
} from "../assessments/assessor.ts";

// O avaliador ativo, que faz as próximas Avaliações, e os que a aplicação conhece. O modelo e a
// credencial vêm do ambiente do backend; daqui só sai se ela existe.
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

export interface AssessorSettingsModule {
  active: ActiveAssessor;
  find(): Promise<AssessorSettings>;
  // Só um avaliador com credencial pode ficar ativo. Nada o troca sem este pedido, nem uma falha.
  save(
    assessor: unknown,
  ): Promise<{ ok: true; assessorSettings: AssessorSettings } | { ok: false; error: "invalid_assessor" | "assessor_not_configured" }>;
  // Chamada paga, de qualquer avaliador, ativo ou não: só por ação explícita do usuário.
  testConnection(assessor: unknown): Promise<{ ok: true; connectionTest: AssessorConnectionTest } | { ok: false; error: "invalid_assessor" }>;
}

const DEFAULT_ASSESSOR: AssessorId = "jev";

export function assessorSettings({ db, assessors }: { db: Db; assessors: Record<AssessorId, Assessor> }): AssessorSettingsModule {
  const activeId = async (): Promise<AssessorId> =>
    (await db.selectFrom("assessorSettings").select("assessor").executeTakeFirst())?.assessor ?? DEFAULT_ASSESSOR;

  const find = async (): Promise<AssessorSettings> => ({
    active: await activeId(),
    assessors: assessorIds.map((id) => ({ id, model: assessors[id].model, configured: assessors[id].configured })),
  });

  return {
    active: async () => assessors[await activeId()],
    find,

    async save(assessor) {
      if (!isAssessorId(assessor)) return { ok: false, error: "invalid_assessor" };
      if (!assessors[assessor].configured) return { ok: false, error: "assessor_not_configured" };
      await db
        .insertInto("assessorSettings")
        .values({ assessor })
        .onConflict((oc) => oc.column("id").doUpdateSet({ assessor, updatedAt: new Date() }))
        .execute();
      return { ok: true, assessorSettings: await find() };
    },

    async testConnection(assessor) {
      if (!isAssessorId(assessor)) return { ok: false, error: "invalid_assessor" };
      const outcome = await failureOnThrow(() => assessors[assessor].testConnection());
      const base = { assessor, requestedModel: assessors[assessor].model };
      return {
        ok: true,
        connectionTest:
          outcome.status === "completed"
            ? { ...base, status: "completed", assessorModel: outcome.model, failureReason: null, message: null }
            : { ...base, status: "failed", assessorModel: null, failureReason: outcome.reason, message: outcome.message },
      };
    },
  };
}
