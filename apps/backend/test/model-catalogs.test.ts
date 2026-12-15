import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FakeAssistant, completed } from "./support/fake-assistant.ts";
import { createTestApp, resetDatabase, type TestApp } from "./support/test-app.ts";

let assistant: FakeAssistant;
let testApp: TestApp;

beforeEach(async () => {
  assistant = new FakeAssistant();
  testApp = await createTestApp({ assistant });
  await resetDatabase(testApp.db);
});

afterEach(async () => {
  await testApp.close();
});

async function getCatalogs() {
  const response = await testApp.app.inject({ method: "GET", url: "/api/settings/model-catalogs" });
  expect(response.statusCode).toBe(200);
  return response.json().modelCatalogs;
}

async function sync() {
  const response = await testApp.app.inject({ method: "POST", url: "/api/settings/model-catalogs/sync" });
  expect(response.statusCode).toBe(200);
  return response.json();
}

const synced = (cli: string) => ({ models: [{ id: `${cli}-1`, name: `Modelo do ${cli}` }], syncedAt: expect.any(String) });

describe("model catalogs", () => {
  it("start empty, and reading them never asks the CLIs", async () => {
    expect(await getCatalogs()).toEqual({ claude: null, codex: null, grok: null, agy: null });
    expect(assistant.listedClis).toEqual([]);
  });

  it("are synced from every CLI and kept", async () => {
    const result = await sync();

    expect(assistant.listedClis.toSorted()).toEqual(["agy", "claude", "codex", "grok"]);
    expect(result.syncs).toEqual(
      ["claude", "codex", "grok", "agy"].map((cli) => ({ cli, status: "completed", failureReason: null, message: null })),
    );
    expect(result.modelCatalogs).toEqual({ claude: synced("claude"), codex: synced("codex"), grok: synced("grok"), agy: synced("agy") });
    expect(await getCatalogs()).toEqual(result.modelCatalogs);
  });

  it("are replaced by a new sync: a model the CLI dropped leaves the list", async () => {
    await sync();
    assistant.modelListings.grok = completed([{ id: "grok-5", name: "Grok 5" }]);

    expect((await sync()).modelCatalogs.grok.models).toEqual([{ id: "grok-5", name: "Grok 5" }]);
  });

  it("keep a CLI's previous list when it fails, without holding back the others", async () => {
    const { modelCatalogs: before } = await sync();
    assistant.modelListings.grok = { status: "failed", reason: "cli_unauthenticated", message: "Not signed in.", usage: null };
    assistant.modelListings.agy = { status: "timed_out" };
    assistant.modelListings.codex = completed([{ id: "gpt-7", name: "GPT-7" }]);

    const { syncs, modelCatalogs } = await sync();

    expect(syncs).toMatchObject([
      { cli: "claude", status: "completed" },
      { cli: "codex", status: "completed" },
      { cli: "grok", status: "failed", failureReason: "cli_unauthenticated", message: "Not signed in." },
      { cli: "agy", status: "timed_out", failureReason: null },
    ]);
    expect(modelCatalogs.grok).toEqual(before.grok);
    expect(modelCatalogs.agy).toEqual(before.agy);
    expect(modelCatalogs.codex.models).toEqual([{ id: "gpt-7", name: "GPT-7" }]);
  });

  it("do not change the models already chosen", async () => {
    const url = "/api/settings";
    await testApp.app.inject({
      method: "PUT",
      url,
      payload: { cli: "agy", models: { claude: "sonnet", codex: null, grok: null, agy: "neon" } },
    });

    await sync();

    expect((await testApp.app.inject({ method: "GET", url })).json().settings).toMatchObject({ cli: "agy", models: { agy: "neon" } });
  });
});
