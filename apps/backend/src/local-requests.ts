import type { onRequestAsyncHookHandler } from "fastify";

// Os nomes pelos quais a API é chamada, com qualquer porta: o Vite encaminha /api para `127.0.0.1` e
// repassa o Origin do navegador (`localhost` e a porta em que ele subiu); o healthcheck do container e
// os testes a chamam por `localhost`.
const LOOPBACK = String.raw`(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?`;
const loopbackHost = new RegExp(`^${LOOPBACK}$`, "i");
const loopbackOrigin = new RegExp(`^https?://${LOOPBACK}$`, "i");

// A API não tem autenticação: só atende quem a chama do próprio computador. Recusa o pedido que chega
// por outro nome (um site que aponta o domínio dele para 127.0.0.1 leria os Processos: DNS rebinding) e
// o que uma página de outra origem faz (um POST simples chega ao handler mesmo sem CORS, e alguns
// acionam a IA). O navegador manda Origin em todo pedido entre origens que não seja GET nem HEAD; sem
// Origin, vale só o Host.
export const refuseForeignRequests: onRequestAsyncHookHandler = async (request, reply) => {
  if (!loopbackHost.test(request.headers.host ?? "")) return reply.code(403).send({ error: "host_not_allowed" });
  const { origin } = request.headers;
  if (origin !== undefined && !loopbackOrigin.test(origin)) return reply.code(403).send({ error: "origin_not_allowed" });
};
