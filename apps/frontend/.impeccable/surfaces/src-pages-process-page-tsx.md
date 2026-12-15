---
version: 1
slug: "src-pages-process-page-tsx"
primary_target: "src/pages/process-page.tsx"
related_targets: ["src/pages/processes-page.tsx","src/pages/settings-page.tsx"]
---

# App do PROBE (Processos, Processo, Configuração)

- Scope: toda a aplicação em apps/frontend. Mode: operate.
- Audience: o autor, em sessões longas no desktop, e quem avalia o projeto e abre o app pela primeira vez.
- Job: conduzir a Etapa atual sem perder de vista o que já foi decidido; num Processo finalizado, entender a Decisão de relance.
- Constraints: fluxos, regras, textos e API não mudam; shadcn/ui como base; identidade do site de apresentação, com outras fontes.

## Direction contract

- THESIS: o Processo é um quadro de cinco colunas, P·R·O·B·E, e a Etapa atual é a coluna aberta. Recusa a pilha única de cartões e o stepper decorativo.
- OWN-WORLD: papel com grade milimetrada, tinta quase preta nas colunas confirmadas, cobalto na atual, colunas futuras em papel vazio; IA sempre tracejada em cobalto, avaliador sempre como barra de distribuição, usuário em tinta cheia. Sofia Sans Semi Condensed nos títulos e Sofia Sans no texto.
- STORY: a pessoa vê quanto já decidiu, o que falta nesta Etapa e o que a bloqueia, e age no próximo passo.
- FIRST VIEWPORT: barra fina com PROBE. e o caminho; abaixo, cinco faixas de altura inteira. As confirmadas (cerca de 11% da largura, tinta) trazem a letra grande e o resumo do que foi decidido; a atual ocupa o resto, com cabeçalho cobalto, a letra, o andamento dos Pontos e o botão do próximo passo à direita. Assinatura: trocar de coluna abre uma e fecha a outra numa transição contínua.
- FORM: cinco colunas, posição 6 da lista, seed:0eaba587f9873920, escolhida pelo usuário na página de decisão.
- FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
