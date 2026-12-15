import { expect, it } from "vitest";
import { loadConfig } from "../src/config.ts";

it("hands the CLIs neither the technical credential nor the assessors' ones", () => {
  const { cliEnv } = loadConfig({
    PROBE_EXECUTOR_TOKEN: "credencial-tecnica-de-teste",
    TYPESAFE_API_KEY: "chave-do-jev",
    CLOUDFLARE_API_TOKEN: "token-do-clef",
    OPENAI_API_KEY: "chave-do-decisions",
    PATH: "/usr/bin",
  });

  expect(cliEnv).toEqual({ PATH: "/usr/bin" });
});
