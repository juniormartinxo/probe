# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- Principal: o autor do projeto, que conduz decisões próprias, técnicas e de produto, e também de negócio, investimento ou pessoais, em sessões longas no desktop.
- Secundário, confirmado: quem avalia o projeto (repositório público e site de apresentação). Abre o app ou um Processo finalizado pela primeira vez e precisa entender, sem explicação, o que é e o que já foi decidido.

## Product Purpose

O PROBE ajuda o usuário a tomar decisões de produto, técnicas, de negócio ou pessoais, sem pular etapas. Conduz cada uma pelas cinco etapas do framework (Problema, Restrições, Opções, Balanceamento, Execução), da descrição livre de um problema a um relatório congelado. Dá certo quando a decisão sai com o problema, as Restrições, as alternativas descartadas com o motivo e o plano registrados.

## Positioning

O método é garantido pela aplicação, não por um prompt. A IA sugere, o avaliador julga com probabilidades e confiança, e só o usuário confirma. Nenhuma sugestão vira fato sozinha.

## Operating Context

- Roda localmente: React + Vite no navegador, backend e PostgreSQL no Docker, executor no host que chama as CLIs de IA, com a conta autenticada em cada uma.
- Chamadas à IA levam de segundos a minutos; a tela é recarregada enquanto uma tentativa está em andamento.
- Na página de Configuração, o usuário escolhe a CLI que atende as próximas chamadas e o modelo de cada uma, numa lista que ele sincroniza com as CLIs. Também marca o avaliador ativo, entre os que têm credencial.
- O resultado sai em Markdown e PDF.

## Capabilities and Constraints

- Três vozes sempre distinguíveis: a IA (sugestão), o avaliador (avaliação: sim, não, informação insuficiente, e a confiança) e o usuário (o que vale).
- Estados que precisam ser achados rápido: Etapa atual, Pontos abertos, Pendências (informação desconhecida, reavaliação, conflito), Opção inviável e o que bloqueia a Confirmação.
- Confiança abaixo de 0,7 nunca decide sozinha.
- Nenhuma CLI é chamada só por abrir uma página. Toda chamada parte de um ato do usuário. Os testes da CLI e do avaliador avisam que são pagos; a sincronização de modelos, que não é.
- Trocar de CLI, de modelo ou de avaliador é sempre escolha do usuário: nem uma falha nem uma sincronização muda o que ele escolheu.
- A tela diz pelo nome quem fez cada Avaliação (Jev, Clef ou Decisions). Chaves nunca aparecem nem são digitadas nela: só se a credencial existe.
- Um Processo finalizado é somente leitura; dá para exportar, reconsiderar ou desdobrar.
- O vocabulário é o do GLOSSARY.md da raiz (Processo, Etapa, Ponto, Bloco, Síntese, Pendência, Escolha…), em português e com as iniciais maiúsculas. Não inventar sinônimos.
- Fluxos, regras, textos e contratos da API não mudam num trabalho visual.
- A base de componentes é o shadcn/ui (Radix + Tailwind 4), preferência declarada do autor.

## Brand Commitments

- Nome: PROBE, escrito "PROBE." com o ponto em cobalto no site de apresentação.
- O site (https://probe.juniormartins.dev, código em `~/apps/jm/probe-site`) é a referência de identidade confirmada: fundo de papel com grade milimetrada discreta, tinta quase preta, azul-cobalto, blocos P·R·O·B·E que mostram o andamento, sugestão da IA sempre tracejada e sinal vermelho para conflito.
- As fontes do site não são compromisso: o autor pediu fontes menos batidas no app, para não ter cara de app feito por IA.

## Evidence on Hand

- Um Processo real finalizado (organização do atendimento ao cliente): `docs/exemplo/relatorio.md` e `.pdf`, e telas em `docs/assets/`.
- Não há clientes, depoimentos nem métricas de uso: não inventar.

## Product Principles

1. O próximo passo e o que o bloqueia aparecem antes do histórico.
2. Dá para ver sempre quem disse o quê: IA, avaliador ou usuário.
3. Incerteza é mostrada, não escondida.
4. O registro é o produto: o relatório merece o mesmo cuidado que o fluxo.

## Accessibility & Inclusion

Sem exigência formal. Manter a semântica e a navegação por teclado do Radix, contraste AA e nunca usar só a cor para indicar estado.
