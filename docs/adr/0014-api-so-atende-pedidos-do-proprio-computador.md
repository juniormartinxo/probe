# A API só atende pedidos do próprio computador

A API do backend não tem autenticação: o PROBE roda no computador de quem o usa, e o `compose.yaml` só publica a porta dela em `127.0.0.1`. Contra o navegador, isso não basta. Um site aberto nele pode apontar o próprio domínio para `127.0.0.1` e ler os Processos como se fosse a origem da API (DNS rebinding). E uma página de outra origem consegue mandar um POST simples, sem corpo ou em `text/plain`, que chega ao handler mesmo sem CORS; alguns deles acionam uma chamada paga à CLI.

A API passa a recusar com 403, antes de qualquer rota, o pedido cujo Host não é de loopback (`localhost`, `127.0.0.1` ou `[::1]`, com qualquer porta) e o que traz um Origin que não é de loopback. Sem Origin, vale só o Host.

## Considered Options

- Autenticar a API com um segredo, como o executor faz: fecharia também o acesso de outros programas do computador, mas o segredo teria de chegar ao navegador, e o uso é de uma pessoa só, na própria máquina.
- Recusar também pelo cabeçalho `Sec-Fetch-Site`: barraria o GET que outra origem faz sem Origin. Ficou de fora porque esse GET não tem efeito e a página não lê a resposta.

## Consequences

Quem chamava a API por outro nome passa a receber 403: o IP do WSL, o IP do computador na rede, um nome no arquivo `hosts` ou outro endereço de `127.0.0.0/8`.

Uma página servida em outra porta de loopback continua aceita: é do próprio computador.

Um GET de outra origem sem Origin (uma imagem, por exemplo) ainda chega ao handler. Por isso um GET da API nunca grava nada nem aciona a IA ou o avaliador; hoje todos só leem.

O Vite encaminha `/api` com o Host do destino (`127.0.0.1`) e o Origin do navegador, e ele próprio recusa um Host que não conhece. O healthcheck do container chama por `localhost`. O executor não muda: o backend o chama por `host.docker.internal`, e ele já exige a credencial técnica.
