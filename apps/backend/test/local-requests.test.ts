import { connect } from "node:net";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FakeAssistant } from "./support/fake-assistant.ts";
import { description } from "./support/process-api.ts";
import { createTestApp, resetDatabase, type TestApp } from "./support/test-app.ts";

let testApp: TestApp;
let assistant: FakeAssistant;

beforeEach(async () => {
  assistant = new FakeAssistant();
  testApp = await createTestApp({ assistant });
  await resetDatabase(testApp.db);
});

afterEach(async () => {
  await testApp.close();
});

type Headers = Record<string, string>;

const listProcesses = (headers: Headers) => testApp.app.inject({ method: "GET", url: "/api/processes", headers });

// Como uma página de outra origem consegue mandar sem preflight: corpo em texto.
const createProcess = (headers: Headers) =>
  testApp.app.inject({
    method: "POST",
    url: "/api/processes",
    headers: { "content-type": "text/plain", ...headers },
    payload: JSON.stringify({ description }),
  });

const testConnection = (headers: Headers) => testApp.app.inject({ method: "POST", url: "/api/settings/connection-test", headers });

const processCount = async () => (await testApp.db.selectFrom("processes").select("id").execute()).length;

describe("A request by a name that is not of this computer", () => {
  it.each([
    "evil.example",
    "evil.example:3210",
    "localhost.evil.example:3210",
    "127.0.0.1.evil.example",
    "evil.example:3210@localhost",
    "192.168.0.10:3210",
  ])("is refused: Host '%s'", async (host) => {
    const response = await listProcesses({ host });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({ error: "host_not_allowed" });
  });

  it.each(["localhost", "localhost:5173", "LocalHost:3000", "127.0.0.1:3210", "[::1]:3210"])("is served by a loopback name: Host '%s'", async (host) => {
    const response = await listProcesses({ host });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ processes: [] });
  });

  // O `inject` sempre manda um Host; sem ele, ou com ele vazio, só por um socket.
  it.each([
    ["without a Host", "GET /api/processes HTTP/1.0\r\n\r\n"],
    ["with an empty Host", "GET /api/processes HTTP/1.1\r\nHost:\r\nConnection: close\r\n\r\n"],
  ])("is refused %s", async (_case, request) => {
    const { port } = new URL(await testApp.app.listen({ host: "127.0.0.1", port: 0 }));

    const response = await new Promise<string>((resolve, reject) => {
      const socket = connect(Number(port), "127.0.0.1", () => socket.write(request));
      let received = "";
      socket.setEncoding("utf8");
      socket.on("data", (chunk) => (received += chunk));
      socket.on("end", () => resolve(received));
      socket.on("error", reject);
    });

    expect(response).toMatch(/^HTTP\/1\.1 403 /);
    expect(response).toContain('{"error":"host_not_allowed"}');
  });

  it("is refused even where there is no route", async () => {
    const response = await testApp.app.inject({ method: "GET", url: "/", headers: { host: "evil.example" } });

    expect(response.statusCode).toBe(403);
  });
});

describe("A request from a page of another origin", () => {
  it.each([
    "https://evil.example",
    "http://evil.example:5173",
    "http://localhost.evil.example",
    "http://localhost:5173.evil.example",
    "http://evil.example@localhost:5173",
    "null",
  ])("never reaches the handler: Origin '%s'", async (origin) => {
    const created = await createProcess({ origin });
    const tested = await testConnection({ origin });

    expect(created.statusCode).toBe(403);
    expect(created.json()).toEqual({ error: "origin_not_allowed" });
    expect(await processCount()).toBe(0);
    expect(tested.statusCode).toBe(403);
    expect(assistant.connection.attempts).toHaveLength(0);
  });

  it.each(["http://localhost:5173", "http://localhost:5174", "http://127.0.0.1:5173", "http://[::1]:5173", "https://localhost"])(
    "is served when the origin is of this computer: Origin '%s'",
    async (origin) => {
      const response = await testConnection({ origin });

      expect(response.statusCode).toBe(200);
      expect(assistant.connection.attempts).toHaveLength(1);
    },
  );

  it("is served as the Vite proxy forwards it, with the Host of the backend and the Origin of the browser", async () => {
    const response = await testApp.app.inject({
      method: "POST",
      url: "/api/processes",
      headers: { host: "127.0.0.1:3210", origin: "http://localhost:5173" },
      payload: { description },
    });

    expect(response.statusCode).toBe(201);
    expect(await processCount()).toBe(1);
  });
});
