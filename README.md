<div align="center">

# PROBE

**Do problema mal descrito à decisão registrada, com a IA ajudando e você decidindo.**

O PROBE ajuda você a tomar decisões de produto, técnicas, de negócio ou pessoais, sem pular etapas.

Você define o problema e passa por Problema, Restrições, Opções, Balanceamento e Execução.
A IA faz as perguntas e sugere caminhos, e um avaliador aponta o que ficou em aberto ou se contradiz.
Nada vale sem a sua confirmação. No fim, um relatório congelado registra o que você decidiu, por quê e qual é o primeiro passo.

[![CI](https://github.com/juniormartinxo/probe/actions/workflows/ci.yml/badge.svg)](https://github.com/juniormartinxo/probe/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-24-5fa04e?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black)
![Fastify](https://img.shields.io/badge/Fastify-5-000000?logo=fastify&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-4169e1?logo=postgresql&logoColor=white)
![Testes](https://img.shields.io/badge/testes-625-brightgreen)

**[Conheça o PROBE no site](https://probe.juniormartins.dev)** · [Relatório de exemplo (PDF)](docs/exemplo/relatorio.pdf)

[Veja um Processo](#um-processo-de-ponta-a-ponta) · [Avaliadores](#três-avaliadores-a-mesma-rubrica) · [Rode localmente](#rodando-localmente) · [Arquitetura](#arquitetura) · [Decisões de projeto](#decisões-de-projeto)

<img src="docs/assets/relatorio.png" alt="Processo finalizado, com as cinco colunas do PROBE: o problema, as Restrições, as Opções, a Escolha com ganhos e perdas e o plano de execução" width="820">

</div>

---

## Por que existe

Decisões técnicas e de produto costumam sair de uma conversa: alguém descreve o sintoma, a primeira solução razoável vira o plano e ninguém registra as restrições, as alternativas descartadas nem como saber se deu certo. O framework PROBE, apresentado por William Calderipe na aula *RFC Rápido: Tomando Decisões em Startups* da [Tech Leads Club](https://app.techleads.club/r/i6CipBUu?utm_source=copy&utm_medium=referral&utm_content=infica-o-comunidade), organiza esse raciocínio em cinco etapas. A aula fala de startups, mas as etapas servem para qualquer decisão que tenha um problema, limites e mais de um caminho:

| Decisão | Uma Restrição | Opções na mesa |
| --- | --- | --- |
| **Evoluir um produto** | Caber em um mês | Agenda online, relatórios, melhorar o que já existe |
| **Escolher uma tecnologia** | Entregar até março | Contratar pronto, construir, adaptar o que já existe |
| **Abrir um negócio** | Investir no máximo R$ 40 mil | Loja física, venda online, começar por encomenda |
| **Fazer um investimento** | Poder resgatar em até um ano | Renda fixa, fundo, quitar uma dívida antes |
| **Mudar de cidade** | Manter o emprego atual | Mudar já, testar por três meses, ficar |

Esta aplicação transforma o framework em um fluxo guiado em que:

- **a aplicação garante o método**: cada etapa tem uma lista fixa de pontos que precisam ser cobertos, e nenhuma etapa avança só porque um modelo de IA disse que estava tudo bem;
- **a IA ajuda, mas não decide**: refina o enunciado, formula as perguntas, resume as respostas, propõe opções e recomenda uma, sempre identificada como sugestão;
- **um modelo de julgamento confere**: o [avaliador que você escolher](#três-avaliadores-a-mesma-rubrica) julga, com probabilidades e confiança, se as respostas cobrem os pontos, se duas respostas se contradizem, se uma opção viola uma restrição e se o plano é compatível com a escolha;
- **o usuário confirma tudo**, e o que ele confirmou fica versionado, com histórico, até ser congelado num relatório que se exporta em Markdown e PDF.

## O framework

| Etapa | O que precisa ficar claro | Como a etapa fecha |
| --- | --- | --- |
| **P**roblema | Problema real versus sintoma; consequência de não resolver; motivo da urgência. | Enunciado confirmado e os três pontos cobertos por respostas ou declarados inaplicáveis com justificativa. |
| **R**estrições | Prazo; pessoas, recursos e sistemas envolvidos; o que é inegociável e o que é só desejável. | Restrições e Preferências registradas como itens próprios; nos dois primeiros pontos, também vale registrar que não há. |
| **O**pções | Eliminar o problema; a solução mais simples, mesmo manual; a alternativa 80/20; a reversibilidade. | Pelo menos uma Opção viável: cada Opção é avaliada contra cada Restrição. |
| **B**alanceamento | Ganhos e perdas; escala; manutenção; a Escolha com o motivo de cada descarte. | Matriz qualitativa (texto, sem nota nem peso) e uma Escolha que se sustenta. |
| **E**xecução | Primeiro passo concreto; como reconhecer sucesso; plano B. | Os três elementos escritos e compatíveis com a Escolha. |

Depois de E vem a Revisão final e a Finalização, que congela o Processo. Uma decisão finalizada pode ser **reconsiderada** (um Processo novo com a cópia de tudo, em que cada mudança passa por avaliação de impacto) ou **desdobrada** em um problema novo que herda só as respostas escolhidas.

## Um Processo de ponta a ponta

As telas abaixo são de um Processo real, feito para este README: um time de suporte com três atendentes, e-mail e WhatsApp sem fila única, decidindo como organizar o atendimento. As perguntas, sínteses e recomendações vieram do Codex pelo executor; as avaliações, do Jev, um dos três [avaliadores](#avaliador). O relatório final está em [`docs/exemplo/relatorio.md`](docs/exemplo/relatorio.md) e em [PDF](docs/exemplo/relatorio.pdf).

### 1. O problema, antes da solução

A descrição original fica preservada como foi digitada. A IA propõe um enunciado e aponta ambiguidades e informações faltantes; o usuário confirma como veio ou corrige.

<img src="docs/assets/enunciado.png" alt="Proposta de enunciado da IA com ambiguidades e informações faltantes, e o campo para o usuário confirmar ou corrigir" width="760">

### 2. Perguntas geradas, cobertura conferida

A IA formula cada Bloco de perguntas a partir do estado do Processo, cada pergunta a serviço de um Ponto da etapa. Respondido o Bloco, a IA sugere quais Pontos ficaram cobertos, o avaliador julga cada um e o usuário confirma a etapa. Se IA e avaliador discordarem, a tela mostra os dois lados e pede uma justificativa.

<img src="docs/assets/avaliacao-do-jev.png" alt="Confirmação da Etapa P com a sugestão da IA e a Avaliação do Jev, com probabilidades, para cada Ponto" width="760">

### 3. Conflitos entre respostas

Quando respostas são confirmadas, o avaliador julga cada par com as respostas que já valem. Aqui, o prazo de janeiro e a dependência de uma API que só sai em março não cabem juntos: a Pendência de conflito bloqueia a confirmação da etapa, e a IA formula a pergunta que ajuda a resolvê-la. Julgamentos com confiança abaixo de 0,7 não decidem sozinhos: vão para o usuário.

<img src="docs/assets/conflito.png" alt="Pendência de conflito entre o prazo e a dependência da API do WhatsApp, com a avaliação do Jev e a pergunta de resolução da IA" width="760">

### 4. Mudou uma resposta, reavalia o que dependia dela

Corrigir uma resposta cria uma Versão nova e preserva a anterior. Cada Confirmação que se apoiava na versão antiga passa por uma Avaliação de impacto; se ela é afetada, vira Pendência de reavaliação até ser reconfirmada.

<img src="docs/assets/reavaliacao.png" alt="Pendência de reavaliação da síntese de um Bloco depois que uma resposta mudou da Versão 1 para a Versão 2" width="760">

### 5. Restrição não se compensa

Cada Opção aceita é avaliada contra cada Restrição. Uma Opção que viola uma Restrição fica inviável, por melhor que seja no resto, e só volta se a Restrição for revista explicitamente, com histórico e reavaliação.

<img src="docs/assets/opcoes.png" alt="Opções sugeridas pela IA e uma do usuário; a contratação de um quarto atendente aparece inviável por violar uma Restrição" width="760">

### 6. A IA recomenda, o usuário escolhe

A Recomendação vem com a justificativa e uma linha da Matriz qualitativa para cada Opção viável. Ela nunca vira Escolha sozinha: a Escolha é um registro próprio, com o motivo de descarte de cada outra Opção viável.

<img src="docs/assets/recomendacao-e-escolha.png" alt="Recomendação da IA a favor do help desk e a Escolha do usuário com os motivos dos descartes" width="760">

## Três avaliadores, a mesma rubrica

A IA que escreve não é a que julga. As Avaliações ficam com um modelo de decisão estruturada, que não gera texto: escolhe entre "sim", "não" e "informação insuficiente", com a probabilidade de cada resposta e a confiança. Você escolhe qual dos três fica ativo.

<table>
  <tr>
    <td align="center" valign="top" width="280"><br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/logos/typesafe-escuro.svg"><img src="docs/assets/logos/typesafe-claro.svg" alt="TypeSafe AI" height="44"></picture><br><br><b><a href="https://docs.typesafe.ai/introduction">Jev</a></b><br>TypeSafe</td>
    <td align="center" valign="top" width="280"><br><img src="docs/assets/logos/cloudflare.svg" alt="Cloudflare" height="44"><br><br><b><a href="https://developers.cloudflare.com/workers-ai/models/clef">Clef</a></b><br>Cloudflare</td>
    <td align="center" valign="top" width="280"><br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/assets/logos/openai-escuro.svg"><img src="docs/assets/logos/openai-claro.svg" alt="OpenAI" height="44"></picture><br><br><b><a href="https://developers.openai.com/api/docs/guides/decisions">Decisions</a></b><br>OpenAI</td>
  </tr>
</table>

Os três recebem as mesmas perguntas e seguem o mesmo limite. Nos julgamentos de impacto, conflito, viabilidade e compatibilidade do plano:

| O avaliador responde | O que acontece |
| --- | --- |
| "Sim" ou "não", com confiança de pelo menos 0,7 | O julgamento vale sozinho. |
| Confiança menor, ou "informação insuficiente" | Você vê as probabilidades e decide. |
| Falha na chamada | Você tenta de novo, ativa outro avaliador ou decide sem ele. |

**Qual é o melhor?** A [One Model Arena](https://arena.juniormartins.dev/), outro projeto do mesmo autor, compara Jev, Clef e Decisions em português, com gabarito, e mostra acertos, custo e tempo. O [relatório com as conclusões](https://arena.juniormartins.dev/relatorio/) traz recomendações por situação. Os testes de lá não usam as perguntas do PROBE: servem para comparar os modelos, não para prever o resultado aqui.

Para definir as credenciais e trocar o ativo, veja [Avaliador](#avaliador).

## Decisões de projeto

As decisões que moldaram o sistema estão registradas em [13 ADRs](docs/adr/), e o vocabulário do domínio, com o nome de cada conceito no código, no [glossário](GLOSSARY.md). As principais:

- **O cumprimento do método não depende de um prompt** ([ADR 0002](docs/adr/0002-perguntas-geradas-pela-ia-com-pontos-fixos.md)). As perguntas são geradas pela IA, mas cada etapa tem uma lista fixa e versionada de Pontos mantida pela aplicação; cada Processo segue a versão com que foi criado.
- **Português direto ao Jev, decidido por experimento** ([ADR 0001](docs/adr/0001-jev-recebe-portugues-sem-traducao.md)). O desenho inicial previa traduzir para inglês com um modelo local. Num corpus de 72 julgamentos, as escolhas em português e em inglês coincidiram em 68, e a diferença ficou só nas de baixa confiança: a tradução saiu do escopo.
- **Um limite de confiança decide quem decide** ([ADR 0003](docs/adr/0003-limite-de-confianca-na-avaliacao-de-impacto.md)). Com confiança de pelo menos 0,7, o julgamento do avaliador age sozinho; abaixo disso, ou com "informação insuficiente", o usuário vê a avaliação bruta e decide. O mesmo limite vale para impacto, conflito, viabilidade e compatibilidade do plano.
- **Um avaliador ativo entre três** ([ADR 0013](docs/adr/0013-um-avaliador-ativo-entre-tres-com-a-mesma-rubrica.md)). Jev, Clef e Decisions recebem a mesma rubrica e seguem o mesmo limite. Cada Avaliação grava quem a fez, e nenhuma falha troca o avaliador sozinha.
- **A Finalização congela o que o usuário viu** ([ADR 0009](docs/adr/0009-finalizacao-congela-o-relatorio-revisado.md)). A Revisão final traz uma impressão digital (SHA-256) do relatório; a Finalização é recusada se algo mudou desde então. Depois dela, um gatilho no banco impede alterar o registro.
- **Reconsiderar copia o registro inteiro, guiado pelo esquema** ([ADR 0010](docs/adr/0010-reconsideracao-copia-o-registro-inteiro-da-origem.md)). As chaves estrangeiras dizem o que remapear e em que ordem gravar, inclusive em ciclos entre tabelas. Uma tabela nova não classificada faz a cópia falhar em vez de sair pela metade.
- **As CLIs são chamadas direto, com a conta do host** ([ADR 0012](docs/adr/0012-executor-chama-as-clis-direto-sem-cloak.md)). O desenho inicial punha um gerenciador de perfis, o Cloak, entre o executor e as CLIs. Ele saiu: para uma conta por CLI, era só um requisito a mais.
- **Nada da IA vira fato sem o usuário.** Sugestões ficam marcadas até serem aceitas, respostas são provisórias até a síntese do Bloco ser confirmada, e cada chamada à IA guarda CLI, modelo e consumo.

## Arquitetura

```mermaid
flowchart LR
    Browser["Navegador"] --> Vite["Frontend<br/>React 19 + Vite"]
    Vite -- "/api" --> API["Backend<br/>Fastify 5 · monólito modular"]
    API --> PG[("PostgreSQL 18")]
    API -- "HTTPS" --> Assessor["Avaliador ativo<br/>Jev · Clef · Decisions"]
    API -- "HTTP + credencial" --> Executor["Executor<br/>Fastify, no host"]
    Executor --> CLIs["claude · codex · grok · agy"]
```

- **Backend** (`apps/backend`): monólito modular em Fastify, com módulos de Processo, IA, avaliações, configurações e relatórios. Kysely sobre PostgreSQL, 22 migrations. A IA e os avaliadores entram por portas (`Assistant`, `Assessor`) que os testes substituem por versões falsas.
- **Executor** (`apps/executor`): adaptador que chama as CLIs de IA da máquina do usuário, com as contas e assinaturas que ele já tem, sem chave de API: as que estiverem no ambiente não chegam às CLIs. Só faz duas coisas com elas, gerar texto e listar os modelos, com comandos predefinidos. Exige uma credencial técnica, não interpola nada em shell, roda cada chamada num diretório vazio e desliga as ferramentas, os MCPs e as personalizações das CLIs.
- **Frontend** (`apps/frontend`): React 19, Tailwind 4 e componentes no estilo shadcn/ui. O Processo aberto é um quadro com uma coluna por Etapa; o visual e as regras dele estão em [`DESIGN.md`](apps/frontend/DESIGN.md). Fala só com `/api` no próprio Vite, então funciona em qualquer porta que ele encontrar.
- **Relatórios**: tela, Markdown e PDF saem do mesmo conteúdo estruturado e congelado, sem nova chamada à IA.

Falhas de CLI ou do avaliador nunca perdem progresso: cada Solicitação à IA guarda suas Tentativas, uma nova tentativa é sempre ato do usuário (que pode trocar de CLI), e o avaliador indisponível não trava o fluxo, só deixa a decisão com o usuário.

## Rodando localmente

Requisitos: Node.js 24, pnpm (a versão vem do `packageManager`), Docker com Compose e, para chamar a IA, pelo menos uma CLI instalada e autenticada (Claude Code, Codex, Grok ou Gemini pelo `agy`).

1. Crie o arquivo de configuração:

   ```sh
   cp .env.example .env.local
   ```

2. No `.env.local`, preencha `PROBE_EXECUTOR_TOKEN` (gere com `openssl rand -hex 32`) e a credencial de pelo menos um [avaliador](#avaliador).
3. Inicie tudo:

   ```sh
   make dev
   ```

   O comando sobe PostgreSQL e backend no Docker, aplica as migrations e inicia o executor e o frontend, que abre em `localhost:5173` (ou na próxima porta livre). A API só responde a quem a chama por `localhost`, `127.0.0.1` ou `[::1]`: por outro nome ou endereço, como o IP do computador na rede, ela recusa o pedido.

4. Na página de Configuração, [escolha a CLI e o modelo](#cli-modelo-e-conta) e marque o [avaliador ativo](#avaliador).

Sem a credencial do avaliador ativo, as avaliações falham com a explicação e as etapas podem ser confirmadas sem elas.

`make help` lista os demais comandos. Depois de atualizar o código, reinicie o `make dev`: ele aplica as migrations novas, e o backend e o executor precisam estar na mesma versão.

### CLI, modelo e conta

Na página de Configuração, "Sincronizar modelos" pergunta a cada CLI quais modelos ela oferece à sua conta. Com a lista, escolha o modelo de cada CLI que quiser usar e marque a que atende as próximas chamadas.

<img src="docs/assets/configuracao.png" alt="Página de Configuração, com o botão Sincronizar modelos e, para cada CLI, um select com o modelo escolhido e a data da última sincronização" width="760">

- **Sincronizar não gera nada nem é cobrado.** A lista fica no banco e só muda quando você sincroniza de novo. Se uma CLI falhar, a página diz o motivo e a lista anterior dela continua valendo.
- **O modelo escolhido nunca muda sozinho.** Se a CLI deixar de listá-lo, ele continua selecionado, com um aviso.
- **"Testar conexão" é uma chamada paga**: pede uma resposta curta à CLI salva, com o modelo dela.
- **Se uma chamada falhar**, você pode tentar de novo com outra CLI que tenha modelo escolhido. A troca nunca é automática.
- **A conta é a que está autenticada na CLI.** Para usar outra, inicie com o diretório de configuração dela no ambiente: `CLAUDE_CONFIG_DIR`, `CODEX_HOME` ou `GROK_HOME`.

### Avaliador

Na mesma página, marque quem faz as próximas Avaliações. O Jev é o ativo até você escolher outro, e só dá para ativar um avaliador com credencial no `.env.local`:

<img src="docs/assets/avaliador.png" alt="Cartão Avaliador da Configuração, com Jev, Clef e Decisions, o modelo de cada um, o botão Testar e o Clef marcado como ativo" width="760">

| Avaliador | Credencial | Modelo (padrão) |
| --- | --- | --- |
| Jev (TypeSafe) | `TYPESAFE_API_KEY` | `JEV_MODEL` (`jev-latest`) |
| Clef (Cloudflare) | `CLOUDFLARE_ACCOUNT_ID` e `CLOUDFLARE_API_TOKEN` | `CLEF_MODEL` (`clef`) |
| Decisions (OpenAI) | `OPENAI_API_KEY` | `DECISIONS_MODEL` (`gpt-6-luna`) |

- **As credenciais ficam só no ambiente do backend**: nunca no banco, no navegador ou nas CLIs. Depois de mudar o `.env.local`, rode `make up`.
- **Para o Clef**, crie um token com permissão de Workers AI e copie o ID da conta, como no [guia da Cloudflare](https://developers.cloudflare.com/workers-ai/get-started/rest-api/).
- **"Testar" é uma chamada paga pequena** ao avaliador, ativo ou não.
- **Se uma Avaliação falhar**, você ativa outro avaliador e tenta de novo, ou decide sem ela. A troca nunca é automática.
- **Cada Avaliação guarda quem a fez.** Trocar o ativo não muda as anteriores, e os relatórios citam o avaliador de cada uma.

## Testes

```sh
make test
```

São 625 testes: 549 no backend, que rodam contra um PostgreSQL de verdade (banco `probe_test`, criado e migrado automaticamente), e 76 no executor, com CLIs falsas. Os testes do backend percorrem o fluxo pela API HTTP, como o frontend faz: criar o Processo, responder, sintetizar, confirmar etapas, abrir e resolver Pendências, finalizar, exportar e derivar. A IA e os avaliadores são substituídos por implementações falsas com roteiro, para cobrir também falhas, incertezas e discordâncias. O [CI](.github/workflows/ci.yml) roda tipos, build e a suíte completa a cada push e pull request.

## Como foi construído

O projeto saiu de um desenho de produto revisado em sessões de perguntas até virar spec, que foi quebrada em issues verticais (cada uma entrega uma fatia testável de ponta a ponta). Cada issue virou um PR com revisão e correções em commits próprios: são 19 PRs de funcionalidade, da criação do Processo à Reconsideração e ao Desdobramento. Depois deles vieram a identidade visual do app, a chamada direta às CLIs, a escolha do modelo numa lista sincronizada e a escolha entre três avaliadores.

O trabalho foi feito com agentes de IA (Claude Code e Codex) num fluxo com papéis definidos: interrogar o plano, escrever a spec, quebrar em tickets, implementar em passos pequenos com testes e revisar contra a spec e as regras do repositório. As skills usadas estão em `.agents/skills/`. O glossário e os ADRs são a memória do projeto: cada termo tem um nome único no código, e cada decisão difícil de reverter tem o seu registro, com as alternativas consideradas.

## Estrutura

```text
apps/
  backend/     API Fastify, domínio do PROBE, migrations e testes de integração
  executor/    ponte autenticada entre o backend e as CLIs de IA
  frontend/    React + Vite, com PRODUCT.md (produto) e DESIGN.md (sistema visual)
docs/
  adr/         decisões de arquitetura e de domínio
  exemplo/     relatório de um Processo finalizado, em Markdown e PDF
GLOSSARY.md    vocabulário do domínio e o nome de cada conceito no código
Makefile       todas as operações do projeto
```

## Licença

O código do PROBE está sob a [licença MIT](LICENSE). As skills em `.agents/skills/` que vêm de [mattpocock/skills](https://github.com/mattpocock/skills), listadas em `skills-lock.json`, também são MIT e mantêm o [aviso de copyright original](.agents/LICENSE-mattpocock-skills).
