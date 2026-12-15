import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from "fastify";
import { afterEach, describe, expect, it } from "vitest";
import type { ConflictInput, CoverageInput } from "../src/modules/assessments/assessor.ts";
import { createClefAssessor } from "../src/modules/assessments/clef-assessor.ts";
import { createDecisionsAssessor } from "../src/modules/assessments/decisions-assessor.ts";
import { stagePointsOf } from "../src/modules/process/stage-points.ts";

// O que é comum aos avaliadores (rubricas, validação, prazo) está em jev-assessor.test.ts; aqui, só o
// que muda no pedido, na resposta e na credencial.

type Handler = (request: FastifyRequest, reply: FastifyReply) => unknown;

let api: FastifyInstance | undefined;

afterEach(async () => {
  await api?.close();
  api = undefined;
});

async function startApi(handler: Handler): Promise<{ url: string; requests: FastifyRequest[] }> {
  const requests: FastifyRequest[] = [];
  api = Fastify();
  api.post("/api", async (request, reply) => {
    requests.push(request);
    return handler(request, reply);
  });
  return { url: `${await api.listen({ host: "127.0.0.1", port: 0 })}/api`, requests };
}

const input: CoverageInput = {
  stage: "P",
  problemStatement: "O deploy leva 40 minutos e bloqueia o time durante a manhã.",
  stagePoints: stagePointsOf(1, "P").slice(0, 2),
  answers: [{ ref: "1.1", wording: "A demora é o problema em si?", answer: "A demora é sintoma de outra coisa" }],
  constraints: [],
  preferences: [],
};

const state = {
  enunciado: input.problemStatement,
  etapa: "P (Problema)",
  respostas: [{ pergunta: "[1.1] A demora é o problema em si?", resposta: "A demora é sintoma de outra coisa" }],
};

const realProblem = { choice: "yes", probabilities: { yes: 0.88, no: 0.1, insufficient: 0.02 }, confidence: 0.81 };
const consequence = { choice: "insufficient", probabilities: { yes: 0.3, no: 0.3, insufficient: 0.4 }, confidence: 0.12 };
const judged = { real_problem: realProblem, consequence };

const timeoutMs = 5_000;

// 130 pares: mais que o dobro do que o Clef aceita por chamada.
const answer = { ...input.answers[0]!, stage: "P" as const };
const manyPairs: ConflictInput = {
  problemStatement: input.problemStatement,
  constraints: [],
  preferences: [],
  clarifications: [],
  pairs: Array.from({ length: 130 }, (_, index) => ({ key: `par_${index}`, answer, other: answer })),
};

describe("Assessment through Clef on Workers AI", () => {
  const clef = (url: string, settings: { accountId?: string | undefined; apiKey?: string | undefined } = {}) =>
    createClefAssessor({ url, accountId: "conta", apiKey: "token-da-cloudflare", model: "clef", timeoutMs, ...settings });

  const answersTo = (request: FastifyRequest) => {
    const { questions } = request.body as { questions: Record<string, unknown> };
    return Object.fromEntries(Object.keys(questions).map((key) => [key, { type: "choice", ...realProblem }]));
  };

  it("sends the same request as to Jev and reads the judgments inside Cloudflare's envelope", async () => {
    const answers = { real_problem: { type: "choice", ...realProblem }, consequence: { type: "choice", ...consequence } };
    const { url, requests } = await startApi(() => ({ success: true, errors: [], result: { model: "clef-1", answers, usage: {} } }));

    const outcome = await clef(url).assessCoverage(input);

    expect(outcome).toEqual({ status: "completed", model: "clef-1", result: judged });
    expect(requests[0]!.headers.authorization).toBe("Bearer token-da-cloudflare");
    const body = requests[0]!.body as { questions: Record<string, { criteria: object }> };
    expect(body).toMatchObject({ model: "clef", state });
    expect(Object.keys(body.questions)).toEqual(["real_problem", "consequence"]);
    expect(Object.keys(body.questions.real_problem!.criteria)).toEqual(["yes", "no", "insufficient"]);
  });

  it("splits an Assessment with more questions than the API takes, with the whole state in each call", async () => {
    const { url, requests } = await startApi((request) => ({ success: true, result: { model: "clef-1", answers: answersTo(request) } }));

    const outcome = await clef(url).assessConflicts(manyPairs);

    const bodies = requests.map((request) => request.body as { state: unknown; questions: object });
    expect(bodies.map((body) => Object.keys(body.questions).length)).toEqual([64, 64, 2]);
    expect(bodies[1]!.state).toEqual(bodies[0]!.state);
    expect(outcome.status === "completed" && Object.keys(outcome.result)).toEqual(manyPairs.pairs.map((pair) => pair.key));
  });

  it("fails the whole Assessment when one of the calls fails, without calling again", async () => {
    let calls = 0;
    const { url, requests } = await startApi((request, reply) =>
      ++calls === 2 ? reply.code(429).send({ success: false }) : { success: true, result: { model: "clef-1", answers: answersTo(request) } },
    );

    expect(await clef(url).assessConflicts(manyPairs)).toMatchObject({ status: "failed", reason: "assessor_rate_limited" });
    expect(requests).toHaveLength(2);
  });

  it("refuses an envelope without success as invalid output", async () => {
    const { url } = await startApi(() => ({ success: false, errors: [{ code: 1, message: "segredo ecoado" }], result: null }));

    const outcome = await clef(url).assessCoverage(input);

    expect(outcome).toMatchObject({ status: "failed", reason: "invalid_output" });
    expect(JSON.stringify(outcome)).not.toContain("segredo ecoado");
  });

  it.each([{ accountId: undefined }, { apiKey: undefined }])("sends nothing without the account or the token (%o)", async (missing) => {
    const { url, requests } = await startApi(() => ({}));
    const assessor = clef(url, missing);

    expect(assessor.configured).toBe(false);
    expect(await assessor.assessCoverage(input)).toMatchObject({
      status: "failed",
      reason: "assessor_not_configured",
      message: expect.stringContaining("CLOUDFLARE_ACCOUNT_ID e CLOUDFLARE_API_TOKEN"),
    });
    expect(requests).toHaveLength(0);
  });
});

describe("Assessment through OpenAI Decisions", () => {
  const decisions = (url: string) => createDecisionsAssessor({ url, apiKey: "chave-da-openai", model: "gpt-6-luna", timeoutMs });

  const listed = (name: string, { choice, probabilities, confidence }: typeof realProblem) => ({
    type: "choice",
    name,
    choice,
    probabilities: Object.entries(probabilities).map(([value, probability]) => ({ value, probability })),
    confidence,
  });

  it("sends the state as text and the questions as a list, and reads the judgments by name", async () => {
    const { url, requests } = await startApi(() => ({
      model: "gpt-6-luna-2026",
      answers: [listed("consequence", consequence), listed("real_problem", realProblem)],
    }));

    const outcome = await decisions(url).assessCoverage(input);

    expect(outcome).toEqual({ status: "completed", model: "gpt-6-luna-2026", result: judged });
    expect(requests[0]!.headers.authorization).toBe("Bearer chave-da-openai");
    const body = requests[0]!.body as { model: string; input: string; questions: { choices: object[] }[] };
    expect(body.model).toBe("gpt-6-luna");
    expect(JSON.parse(body.input)).toEqual(state);
    expect(body.questions).toMatchObject([
      { type: "choice", name: "real_problem", instructions: expect.stringContaining("Problema real versus sintoma") },
      { type: "choice", name: "consequence" },
    ]);
    expect(body.questions[0]!.choices).toEqual([
      { value: "yes", description: expect.any(String) },
      { value: "no", description: expect.any(String) },
      { value: "insufficient", description: expect.any(String) },
    ]);
  });

  it.each([
    ["a refusal", { type: "refusal", name: "consequence" }],
    ["a repeated choice in the distribution", {
      ...listed("consequence", consequence),
      probabilities: ["yes", "yes", "insufficient"].map((value) => ({ value, probability: 0.5 })),
    }],
    ["a distribution missing a choice", { ...listed("consequence", consequence), probabilities: [{ value: "yes", probability: 1 }] }],
  ])("refuses %s as invalid output, never inferring a choice", async (_case, second) => {
    const { url } = await startApi(() => ({ model: "gpt-6-luna", answers: [listed("real_problem", realProblem), second] }));

    expect(await decisions(url).assessCoverage(input)).toMatchObject({
      status: "failed",
      reason: "invalid_output",
      message: "O Decisions não devolveu um julgamento válido para: consequence.",
    });
  });

  it("names the assessor, the model and the variable to check when the API refuses the request", async () => {
    const { url } = await startApi((_request, reply) => reply.code(404).send({ error: { message: "segredo ecoado" } }));

    expect(await decisions(url).testConnection()).toEqual({
      status: "failed",
      reason: "assessor_error",
      message: "O Decisions recusou a Avaliação com o modelo gpt-6-luna (HTTP 404). Confira DECISIONS_MODEL.",
    });
  });
});
