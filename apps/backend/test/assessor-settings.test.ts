import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { assumptionText } from "../src/modules/reports/report-document.ts";
import { ASSESSOR_MODEL, FakeAssessor, impactOutcome } from "./support/fake-assessor.ts";
import { processApi } from "./support/process-api.ts";
import { createTestApp, resetDatabase, type TestApp } from "./support/test-app.ts";

let testApp: TestApp;
let jev: FakeAssessor;
let clef: FakeAssessor;
const api = processApi(() => testApp);

beforeEach(async () => {
  jev = new FakeAssessor();
  clef = new FakeAssessor({ id: "clef" });
  testApp = await createTestApp({ assessor: jev, assessors: { clef, decisions: new FakeAssessor({ id: "decisions", configured: false }) } });
  await resetDatabase(testApp.db);
});

afterEach(async () => {
  await testApp.close();
});

const find = async (app = testApp) => (await app.app.inject({ method: "GET", url: "/api/settings/assessor" })).json().assessorSettings;

const activate = (assessor: unknown) => testApp.app.inject({ method: "PUT", url: "/api/settings/assessor", payload: { assessor } });

const test = (assessor: unknown) =>
  testApp.app.inject({ method: "POST", url: "/api/settings/assessor/connection-test", payload: { assessor } });

const unavailable = { status: "failed", reason: "assessor_unavailable", message: "O Clef está fora do ar." } as const;

describe("active assessor", () => {
  it("is the Jev until another is chosen, and tells which ones have a credential", async () => {
    expect(await find()).toEqual({
      active: "jev",
      assessors: [
        { id: "jev", model: ASSESSOR_MODEL, configured: true },
        { id: "clef", model: ASSESSOR_MODEL, configured: true },
        { id: "decisions", model: ASSESSOR_MODEL, configured: false },
      ],
    });
  });

  it("keeps the choice across restarts, without touching the CLI settings", async () => {
    const response = await activate("clef");

    expect(response.statusCode).toBe(200);
    expect(response.json().assessorSettings.active).toBe("clef");
    const restarted = await createTestApp();
    expect((await find(restarted)).active).toBe("clef");
    await restarted.close();
    expect(await testApp.db.selectFrom("settings").selectAll().execute()).toEqual([]);
  });

  it.each([
    ["without a credential", "decisions", 409, "assessor_not_configured"],
    ["that does not exist", "outro", 400, "invalid_assessor"],
    ["missing from the request", undefined, 400, "invalid_assessor"],
  ])("refuses an assessor %s and keeps the active one", async (_case, assessor, status, error) => {
    const response = await activate(assessor);

    expect(response.statusCode).toBe(status);
    expect(response.json()).toEqual({ error });
    expect((await find()).active).toBe("jev");
  });

  it("makes the next Assessments, and each past one keeps the assessor that made it", async () => {
    const { id } = await api.processWithClosedPoints();
    const first = await api.assess(id);
    await activate("clef");
    const second = await api.assess(id);

    expect([first.assessor, second.assessor]).toEqual(["jev", "clef"]);
    expect((await api.getProcess(id)).stageAssessments.map((item: { assessor: string }) => item.assessor)).toEqual(["jev", "clef"]);
    expect([jev.inputs.length, clef.inputs.length]).toEqual([1, 1]);
  });

  it("is never replaced on a failure: the user switches and tries again", async () => {
    const { id } = await api.processWithClosedPoints();
    await activate("clef");
    clef.willRespond(unavailable);

    expect(await api.assess(id)).toMatchObject({ status: "failed", assessor: "clef", assessorModel: null, failureReason: "assessor_unavailable" });
    expect(jev.inputs).toHaveLength(0);
    expect((await find()).active).toBe("clef");

    await activate("jev");
    expect(await api.assess(id)).toMatchObject({ status: "completed", assessor: "jev" });
  });
});

describe("the assessor in the report", () => {
  const post = (url: string, payload: Record<string, unknown>) => testApp.app.inject({ method: "POST", url, payload });

  // Finaliza um Processo com o primeiro elemento do plano mantido contra o Clef; devolve o endereço dele.
  async function finalizedAgainstClef(): Promise<string> {
    const { id } = await api.processInStageE();
    const url = `/api/processes/${id}`;
    await activate("clef");
    clef.willAssessPlan(impactOutcome("no"));
    await api.recordPlan(id);
    const planAssessmentId = (await api.getProcess(id)).executionPlan[0].compatibility.assessment.id;
    await post(`${url}/execution-plan/first_step/decision`, { planAssessmentId, justification: "Cabe no mesmo workflow." });
    expect((await api.confirmStage(id, { stageAssessmentId: null }, "E")).statusCode).toBe(201);
    const review = await testApp.app.inject({ method: "GET", url: `${url}/final-review` });
    const { fingerprint } = review.json().finalReview;
    expect((await post(`${url}/finalization`, { fingerprint })).statusCode).toBe(201);
    return url;
  }

  it("is the one that judged, even after another becomes the active one", async () => {
    const url = await finalizedAgainstClef();
    await activate("jev");

    const markdown = (await testApp.app.inject({ method: "GET", url: `${url}/report.md` })).body;
    expect(markdown).toContain("Elemento do plano mantido contra o Clef");
  });

  it("is the Jev in a report frozen before the others existed, which does not name it", () => {
    const assumption = { kind: "plan_element_kept" as const, stage: "E" as const, subject: "Primeiro passo", text: null };

    expect(assumptionText(assumption)).toBe("Elemento do plano mantido contra o Jev");
  });
});

describe("assessor connection test", () => {
  it("tries the given assessor, active or not, and leaves the active one as it is", async () => {
    const response = await test("clef");

    expect(response.statusCode).toBe(200);
    expect(response.json().connectionTest).toEqual({
      assessor: "clef",
      status: "completed",
      requestedModel: ASSESSOR_MODEL,
      assessorModel: ASSESSOR_MODEL,
      failureReason: null,
      message: null,
    });
    expect((await find()).active).toBe("jev");
  });

  it("brings why it failed", async () => {
    clef.connectionOutcomes.push(unavailable);

    expect((await test("clef")).json().connectionTest).toMatchObject({
      status: "failed",
      assessorModel: null,
      failureReason: "assessor_unavailable",
      message: unavailable.message,
    });
  });

  it("refuses an unknown assessor", async () => {
    expect((await test("outro")).statusCode).toBe(400);
  });
});
