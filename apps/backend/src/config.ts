export interface Config {
  databaseUrl: string;
  host: string;
  port: number;
  executorUrl: string;
  // Opcional para o backend subir; sem ela, as solicitações à IA falham com a explicação.
  executorToken: string | undefined;
  // Prazo do backend para cada geração no executor.
  executorDeadlineMs: number;
  // Modelo do claude nas novas solicitações enquanto o usuário não escolhe outro na configuração.
  aiModel: string;
  // Credenciais opcionais para o backend subir; sem a do avaliador ativo, as Avaliações falham com a explicação.
  jev: { apiKey: string | undefined; model: string };
  clef: { accountId: string | undefined; apiKey: string | undefined; model: string };
  decisions: { apiKey: string | undefined; model: string };
  // Prazo de cada chamada a um avaliador.
  assessorTimeoutMs: number;
}

// Folga sobre o tempo máximo do executor, para que ele responda "timed_out" antes de o backend desistir.
const EXECUTOR_DEADLINE_GRACE_MS = 30_000;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const databaseUrl = env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL não definida.");
  const port = Number(env.PORT ?? "3000");
  if (!Number.isInteger(port) || port <= 0) throw new Error(`PORT inválida: ${env.PORT}`);
  const executorTimeoutMs = Number(env.PROBE_EXECUTOR_TIMEOUT_MS || "300000");
  if (!Number.isInteger(executorTimeoutMs) || executorTimeoutMs <= 0) {
    throw new Error(`PROBE_EXECUTOR_TIMEOUT_MS inválida: ${env.PROBE_EXECUTOR_TIMEOUT_MS}`);
  }
  const assessorTimeoutMs = Number(env.PROBE_ASSESSOR_TIMEOUT_MS || "60000");
  if (!Number.isInteger(assessorTimeoutMs) || assessorTimeoutMs <= 0) {
    throw new Error(`PROBE_ASSESSOR_TIMEOUT_MS inválida: ${env.PROBE_ASSESSOR_TIMEOUT_MS}`);
  }
  return {
    databaseUrl,
    host: env.HOST ?? "localhost",
    port,
    executorUrl: env.PROBE_EXECUTOR_URL || "http://127.0.0.1:3211",
    executorToken: env.PROBE_EXECUTOR_TOKEN || undefined,
    executorDeadlineMs: executorTimeoutMs + EXECUTOR_DEADLINE_GRACE_MS,
    aiModel: env.PROBE_CLAUDE_MODEL || "sonnet",
    jev: { apiKey: env.TYPESAFE_API_KEY || undefined, model: env.JEV_MODEL || "jev-latest" },
    clef: {
      accountId: env.CLOUDFLARE_ACCOUNT_ID || undefined,
      apiKey: env.CLOUDFLARE_API_TOKEN || undefined,
      model: env.CLEF_MODEL || "clef",
    },
    decisions: { apiKey: env.OPENAI_API_KEY || undefined, model: env.DECISIONS_MODEL || "gpt-6-luna" },
    assessorTimeoutMs,
  };
}
