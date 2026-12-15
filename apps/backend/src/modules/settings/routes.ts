import type { FastifyPluginAsync, FastifyReply } from "fastify";
import type { AssessorSettingsModule } from "./assessor-settings.ts";
import type { ModelCatalogsModule } from "./model-catalogs.ts";
import type { SettingsModule } from "./settings.ts";

// A CLI e os modelos pedidos, como vieram; se são válidos, o módulo decide.
function settingsFrom(body: unknown): { cli: unknown; models: unknown } {
  if (typeof body !== "object" || body === null) return { cli: undefined, models: undefined };
  const { cli, models } = body as Record<string, unknown>;
  return { cli, models };
}

// O avaliador pedido, como veio; se é válido, o módulo decide.
const assessorFrom = (body: unknown): unknown =>
  typeof body === "object" && body !== null ? (body as Record<string, unknown>).assessor : undefined;

// Se o navegador desistir da resposta, a CLI é interrompida em vez de seguir sem ninguém esperando.
function abandonedBy(reply: FastifyReply): AbortSignal {
  const cancellation = new AbortController();
  reply.raw.on("close", () => {
    if (!reply.raw.writableFinished) cancellation.abort();
  });
  return cancellation.signal;
}

export const settingsRoutes =
  ({
    settings,
    modelCatalogs,
    assessor,
  }: {
    settings: SettingsModule;
    modelCatalogs: ModelCatalogsModule;
    assessor: AssessorSettingsModule;
  }): FastifyPluginAsync =>
  async (app) => {
    // Só lê o banco: abrir a página de configuração nunca chama a IA.
    app.get("/settings", async () => ({ settings: await settings.find() }));

    app.put("/settings", async (request, reply) => {
      const result = await settings.save(settingsFrom(request.body));
      if (!result.ok) return reply.code(400).send({ error: result.error });
      return { settings: result.settings };
    });

    app.post("/settings/connection-test", async (_request, reply) => ({
      connectionTest: await settings.testConnection(abandonedBy(reply)),
    }));

    app.get("/settings/model-catalogs", async () => ({ modelCatalogs: await modelCatalogs.find() }));

    app.post("/settings/model-catalogs/sync", async (_request, reply) => modelCatalogs.sync(abandonedBy(reply)));

    // O avaliador ativo e, de cada um, o modelo e se há credencial; nunca a credencial.
    app.get("/settings/assessor", async () => ({ assessorSettings: await assessor.find() }));

    app.put("/settings/assessor", async (request, reply) => {
      const result = await assessor.save(assessorFrom(request.body));
      if (!result.ok) return reply.code(result.error === "assessor_not_configured" ? 409 : 400).send({ error: result.error });
      return { assessorSettings: result.assessorSettings };
    });

    app.post("/settings/assessor/connection-test", async (request, reply) => {
      const result = await assessor.testConnection(assessorFrom(request.body));
      if (!result.ok) return reply.code(400).send({ error: result.error });
      return { connectionTest: result.connectionTest };
    });
  };
