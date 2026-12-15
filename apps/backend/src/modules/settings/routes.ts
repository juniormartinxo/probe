import type { FastifyPluginAsync, FastifyReply } from "fastify";
import type { ModelCatalogsModule } from "./model-catalogs.ts";
import type { SettingsModule } from "./settings.ts";

// A CLI e os modelos pedidos, como vieram; se são válidos, o módulo decide.
function settingsFrom(body: unknown): { cli: unknown; models: unknown } {
  if (typeof body !== "object" || body === null) return { cli: undefined, models: undefined };
  const { cli, models } = body as Record<string, unknown>;
  return { cli, models };
}

// Se o navegador desistir da resposta, a CLI é interrompida em vez de seguir sem ninguém esperando.
function abandonedBy(reply: FastifyReply): AbortSignal {
  const cancellation = new AbortController();
  reply.raw.on("close", () => {
    if (!reply.raw.writableFinished) cancellation.abort();
  });
  return cancellation.signal;
}

export const settingsRoutes =
  ({ settings, modelCatalogs }: { settings: SettingsModule; modelCatalogs: ModelCatalogsModule }): FastifyPluginAsync =>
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
  };
