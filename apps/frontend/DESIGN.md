---
name: PROBE
description: Um quadro de cinco colunas, P·R·O·B·E, em papel, tinta e cobalto, que conduz uma decisão até o relatório.
colors:
  primary: "#2747d1"
  primary-foreground: "#ffffff"
  cobalt-deep: "#1b35a6"
  cobalt-soft: "#eef0fb"
  background: "#f4f2ec"
  card: "#fbfaf7"
  field: "#ffffff"
  ink: "#15171c"
  secondary-foreground: "#2a2d35"
  ink-line: "#363943"
  ink-muted: "#b4b5b3"
  muted-foreground: "#565a64"
  secondary: "#ebe8df"
  border: "#dad6cb"
  input: "#918d80"
  destructive: "#b42d19"
  signal: "#d23c26"
  signal-soft: "#faece8"
  signal-line: "#e3a79c"
  amber: "#c97a12"
  amber-ink: "#7c4a06"
  amber-soft: "#f6ead3"
  moss: "#3f7a4f"
  moss-ink: "#24573a"
  moss-soft: "#dcebdf"
typography:
  stage-letter:
    fontFamily: "Sofia Sans Semi Condensed Variable, Sofia Sans Variable, ui-sans-serif, sans-serif"
    fontSize: "4rem"
    fontWeight: 800
    lineHeight: 0.8
  display:
    fontFamily: "Sofia Sans Semi Condensed Variable, Sofia Sans Variable, ui-sans-serif, sans-serif"
    fontSize: "3rem"
    fontWeight: 800
    lineHeight: 1
  headline:
    fontFamily: "Sofia Sans Semi Condensed Variable, Sofia Sans Variable, ui-sans-serif, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 800
    lineHeight: 1
  stage-name:
    fontFamily: "Sofia Sans Semi Condensed Variable, Sofia Sans Variable, ui-sans-serif, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.25
  title:
    fontFamily: "Sofia Sans Semi Condensed Variable, Sofia Sans Variable, ui-sans-serif, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.25
  subtitle:
    fontFamily: "Sofia Sans Semi Condensed Variable, Sofia Sans Variable, ui-sans-serif, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.25
  item-title:
    fontFamily: "Sofia Sans Semi Condensed Variable, Sofia Sans Variable, ui-sans-serif, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.25
  text-base:
    fontFamily: "Sofia Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.5
  text-sm:
    fontFamily: "Sofia Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  text-xs:
    fontFamily: "Sofia Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.45
  button:
    fontFamily: "Sofia Sans Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1
rounded:
  sm: "5px"
  md: "7px"
  lg: "8px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "8": "32px"
  "9": "36px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.cobalt-deep}"
  button-outline:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "40px"
  button-outline-hover:
    backgroundColor: "{colors.background}"
  button-ghost:
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "40px"
  button-paper:
    backgroundColor: "{colors.card}"
    textColor: "{colors.cobalt-deep}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "40px"
  button-paper-hover:
    backgroundColor: "{colors.field}"
  badge-confirmed:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.background}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
  badge-ai:
    backgroundColor: "{colors.cobalt-soft}"
    textColor: "{colors.cobalt-deep}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
  input:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    typography: "{typography.text-base}"
    rounded: "{rounded.md}"
    padding: "4px 12px"
    height: "40px"
  select:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    typography: "{typography.text-sm}"
    rounded: "{rounded.md}"
    padding: "0 36px 0 12px"
    height: "40px"
  callout-ai:
    backgroundColor: "{colors.cobalt-soft}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "20px"
  spine-done:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.background}"
    padding: "24px 20px"
  spine-done-hover:
    backgroundColor: "{colors.secondary-foreground}"
  spine-current:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    padding: "24px 20px"
  spine-current-hover:
    backgroundColor: "{colors.cobalt-deep}"
  spine-ahead:
    backgroundColor: "{colors.background}"
    textColor: "{colors.muted-foreground}"
    padding: "24px 20px"
  panel-header-current:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    padding: "16px 32px"
---

# Design System: PROBE

## Overview

**Creative North Star: "O Quadro de Cinco Colunas"**

O Processo aberto é um quadro com cinco colunas, uma por Etapa: P, R, O, B, E. Uma coluna fica aberta, com o trabalho. As outras são lombadas: mostram a letra e, quando há largura, o nome e o que já foi decidido. A cor da coluna diz o estado da Etapa.

O material é papel milimetrado, tinta quase preta e um único azul, o cobalto. A superfície é plana e o tema é só claro. A cor forte fica nas colunas, nos cabeçalhos e na ação principal; o resto é papel e linha fina.

Quem disse o quê tem forma própria, não só cor. A IA é tracejada em cobalto. O avaliador é uma barra de distribuição. O que o usuário confirmou é tinta cheia.

**Key Characteristics:**
- Cinco colunas, sempre na ordem P·R·O·B·E, com uma só aberta.
- Três estados de Etapa: tinta, cobalto e papel com grade.
- Três vozes com três formas: tracejado, barra e tinta.
- O próximo passo aparece no cabeçalho da coluna e vem primeiro no conteúdo.
- Textos pequenos maiores que o padrão do Tailwind.
- Superfícies planas, separadas por linha e tom.

## Colors

Papel quente, tinta quase preta e um azul-cobalto; vermelho, âmbar e musgo só aparecem com significado.

### Primary
- **Cobalto** (`primary`, #2747d1): coluna e cabeçalho da Etapa atual, botão principal, links, seleção, foco e o tracejado da IA. No quadro do Processo finalizado, marca a coluna da Escolha.
- **Cobalto profundo** (`cobalt-deep`, #1b35a6): hover do cobalto e texto sobre fundo de IA.
- **Cobalto claro** (`cobalt-soft`, #eef0fb): fundo do que a IA sugere e da alternativa marcada num campo de escolha.

### Secondary
- **Sinal** (`signal`, #d23c26): a parte ruim da barra do avaliador e o ponto de aviso na navegação estreita. Não é cor de texto.
- **Vermelho de texto** (`destructive`, #b42d19): mensagens de erro, violação de Restrição, "Pede revisão" e Badge de Opção inviável.
- **Sinal claro e linha de sinal** (`signal-soft`, #faece8; `signal-line`, #e3a79c): fundo e borda do que bloqueia a Confirmação e da Opção inviável.

### Tertiary
- **Âmbar** (`amber`, #c97a12; `amber-soft`, #f6ead3; `amber-ink`, #7c4a06): informação insuficiente na barra do avaliador, falha ou decisão à espera, rascunho não salvo.
- **Musgo** (`moss`, #3f7a4f; `moss-soft`, #dcebdf; `moss-ink`, #24573a): a parte boa da barra do avaliador, Ponto coberto, Opção viável, elemento compatível.

### Neutral
- **Papel** (`background`, #f4f2ec): fundo do app e texto sobre a tinta.
- **Folha** (`card`, #fbfaf7): fundo da coluna aberta, dos cartões e dos botões de contorno.
- **Campo** (`field`, #ffffff): fundo de campos, alternativas e Opções aceitas viáveis. No código é `bg-white`.
- **Tinta** (`ink`, #15171c): texto principal e fundo do que foi confirmado.
- **Tinta em hover** (`secondary-foreground`, #2a2d35): hover das lombadas confirmadas.
- **Linha na tinta** (`ink-line`, #363943) e **texto apagado na tinta** (`ink-muted`, #b4b5b3): divisórias e texto secundário sobre a tinta.
- **Texto secundário** (`muted-foreground`, #565a64): explicações, datas e rótulos sobre papel.
- **Papel escuro** (`secondary`, #ebe8df): Badge neutro e cabeçalho de uma Etapa à frente.
- **Linha** (`border`, #dad6cb): divisórias e bordas de cartão.
- **Linha de campo** (`input`, #918d80): borda de campos e de botões de contorno.

### Named Rules
**Regra do Estado da Etapa.** Tinta é Etapa confirmada. Cobalto é Etapa atual. Papel com grade é Etapa à frente. Vale para lombadas, blocos P·R·O·B·E e navegação estreita. Nos blocos pequenos, a Etapa à frente é papel com borda, sem grade.

**Regra do Cobalto Cheio e do Cobalto Tracejado.** Cobalto cheio é a Etapa atual, a ação ou a Escolha. Cobalto tracejado é a IA. Os dois nunca trocam de papel.

**Regra do "Sim" do avaliador.** Na barra do avaliador, a cor segue a notícia, não a palavra. "Sim" é musgo quando cobre ou é compatível, e sinal quando viola, conflita ou afeta. "Insuficiente" é sempre âmbar.

## Typography

**Display Font:** Sofia Sans Semi Condensed Variable (com Sofia Sans Variable e ui-sans-serif)
**Body Font:** Sofia Sans Variable (com ui-sans-serif e system-ui)

Uma família em duas larguras. A semicondensada fica nos títulos e nas letras das Etapas; a normal, no texto e nos controles. As fontes são servidas pelo próprio app.

### Hierarchy
- **Stage letter** (800, 4rem, 0.8): a letra da Etapa na lombada larga, no cabeçalho da coluna e no quadro finalizado. Na lombada estreita cai para 2.75rem.
- **Display** (800, 3rem, 1): só "Novo Processo", na página inicial.
- **Headline** (800, 2.25rem, 1): título de página, como "Relatório da Decisão" e "Configuração". A lista de Processos e a Escolha no quadro finalizado usam 1.875rem com peso 700.
- **Stage name** (700, 1.75rem, 1.25): nome da Etapa no cabeçalho da coluna aberta.
- **Title** (700, 1.5rem, 1.25): título de cada parte da coluna e de cada seção do relatório. A Pergunta usa 1.375rem.
- **Subtitle** (700, 1.25rem, 1.25): título dentro de uma parte e nome da Etapa na lombada.
- **Item title** (700, 1.125rem, 1.25): nome de um item, como um Ponto avaliado ou uma Opção na matriz.
- **Body** (`text-base`, 400, 1.0625rem, 1.5): texto digitado nos campos, alternativas de resposta e o texto em vigor de uma síntese ou do plano.
- **Body, controles** (`text-sm`, 400, 1rem, 1.5): o corpo padrão da coluna e do relatório. Com peso 600, é o texto de botões e rótulos.
- **Label** (`text-xs`, 400, 0.875rem, 1.45): datas, origem, legenda da barra do avaliador, resumo da lombada. Com peso 600, é o texto do Badge.

O texto corrido para em 72ch; as seções do relatório, em 76ch. Números que mudam ou se comparam usam algarismos tabulares.

### Named Rules
**Regra dos Corpos Redefinidos.** `src/index.css` muda a escala do Tailwind: `text-xs` é 14px, `text-sm` é 16px e `text-base` é 17px. A Sofia Sans desenha miúdo. 14px é o menor texto do app. Não leia essas classes com os valores padrão.

## Layout

**Barra do topo.** Fixa, com 64px de altura: "PROBE." com o ponto em cobalto, o caminho e as ações da página à direita. O caminho some abaixo de 768px.

**Quadro de colunas.** A partir de 1024px, as cinco colunas ficam lado a lado e ocupam a altura abaixo da barra. A coluna aberta toma a largura que sobra; o conteúdo dela para em 62rem. O cabeçalho da coluna fica preso sob a barra.

| Largura | Colunas fechadas |
| --- | --- |
| 1280px ou mais | Lombada de `clamp(10.5rem, 12vw, 13rem)`: letra, nome e resumo do que foi decidido |
| 1024px a 1279px | Lombada de 4.5rem, só com a letra |
| Abaixo de 1024px | Sem lombadas: cinco botões de 44px numa faixa presa sob a barra |

**Lombadas só com a letra.** Além da faixa de 1024px a 1279px, elas aparecem em qualquer largura com colunas quando a Etapa B está aberta e a Matriz qualitativa tem quatro ou mais Opções. A matriz precisa do espaço. O nome da Etapa continua no `aria-label`.

**Ordem dentro da coluna atual.** Primeiro o que bloqueia: Reavaliações, conflitos e Pendências. Depois a parte do próximo passo, os Pontos da Etapa e o resto na ordem da Etapa. Quando existe, a Revisão final vem antes do que ela resume.

**Processo finalizado.** As cinco colunas viram um quadro fixo, na proporção `1fr 1fr 1fr 1.2fr 1.2fr`. Abaixo vem o relatório, em até 76rem, com índice lateral de 15rem a partir de 1024px. Em telas menores, as colunas empilham.

**Configuração.** Uma coluna de até 48rem sobre a grade de papel, com um cartão por assunto: "CLI e modelo", "Conexão" e "Avaliador". No primeiro, cada CLI é uma linha entre divisórias, com o rádio à esquerda (11rem) e o modelo à direita. O cartão "Avaliador" usa as mesmas linhas, com o modelo e o botão "Testar" à direita. Abaixo de 640px, o que está à direita desce para baixo do nome.

**Ritmo.** Base de 4px. Itens próximos usam 4px a 12px; blocos e cartões, 16px a 24px por dentro; partes da coluna ficam a 36px uma da outra. As margens laterais da coluna são de 16px no celular e 32px a partir de 640px.

### Named Rules
**Regra do Próximo Passo Primeiro.** O botão no cabeçalho da coluna atual e a primeira parte do trabalho saem da mesma função, `nextStep`. O que ela pede é renderizado primeiro. As chaves dos componentes mantêm montado o que muda de lugar, para não perder o que está nos campos.

## Elevation & Depth

O sistema é plano. A profundidade vem do tom (papel, folha, campo branco) e de linhas de 1px. Cartões, botões, campos e colunas não têm sombra.

### Shadow Vocabulary
- **Painel lateral** (`box-shadow: -24px 0 48px -32px rgb(21 23 28 / 0.5)`): só no painel do Resumo do entendimento, que fica sobre a página, com o fundo escurecido em tinta a 35%.

A Matriz qualitativa mostra uma borda esmaecida à direita enquanto há coluna escondida. É um aviso de rolagem, não elevação.

**Movimento.** Trocar de Etapa abre uma coluna e fecha a outra com a View Transition do navegador: 300ms no grupo e 180ms na troca de imagem, com `cubic-bezier(0.2, 0.7, 0.2, 1)`. Depois da troca, a página volta ao topo e o foco vai para o título da coluna. Controles mudam de cor em 150ms. O tracejado da IA anda em ciclos de 700ms enquanto ela trabalha.

### Named Rules
**Regra do Movimento Reduzido.** Com `prefers-reduced-motion`, a troca de coluna acontece sem transição, a rolagem até o próximo passo é direta e as animações param. A mudança de estado continua visível.

## Shapes

Cantos discretos: 5px em Badges e blocos P·R·O·B·E, 7px em botões e campos, 8px em cartões e avisos. A caixa de seleção usa 4px. As colunas, os cabeçalhos, a faixa da IA trabalhando e a faixa da atualização que falhou têm canto reto. Círculo completo só no botão de rádio, na barra do avaliador e nos pontos de aviso.

Bordas sólidas têm 1px. O tracejado em cobalto é reservado à IA. A grade de papel (`bg-grid-paper`) tem linhas de 1px em tinta a 4%, a cada 28px. Ela marca as Etapas à frente e o fundo das páginas de Processos e Configuração. Não vai atrás do trabalho da coluna aberta.

Os ícones são do Lucide, em traço, com 16px nos botões e 20px nos Pontos e avisos. Ícone de estado sempre acompanha texto.

## Components

### Buttons
Firmes e planos. No máximo um botão principal por grupo de ações.
- **Shape:** cantos de 7px; alturas de 36px (`sm`), 40px (padrão) e 48px (`lg`, para a ação que fecha uma parte).
- **Primary:** cobalto com texto branco; hover em cobalto profundo.
- **Outline:** folha com borda de campo; no hover a borda vira tinta.
- **Ghost:** sem fundo; hover em tinta a 7%. Para cancelar, descartar e navegar.
- **Paper:** folha com texto em cobalto profundo. Só sobre o cabeçalho em tinta ou cobalto; no de tinta, o texto é tinta.
- **States:** foco com anel de 3px em cobalto a 50% (branco a 60% no `paper`); pressionado encolhe a 98%; desabilitado fica a 45% de opacidade. Enquanto salva ou sincroniza, o rótulo muda ("Salvando…", "Sincronizando…"); o ícone de sincronizar gira, menos com movimento reduzido.

**Regra dos Botões de Mesmo Peso.** Quando o avaliador não tem certeza, as respostas possíveis usam a mesma variante e o mesmo tamanho: `outline`, `sm`. É assim em "Viola a Restrição" e "Cumpre a Restrição", e em "Abrir Pendência de conflito" e "Não é conflito". O app não sugere lado por meio do botão.

### Chips
Badges de 5px de raio, texto de 14px com peso 600 e 2px por 8px de espaço interno.
- **Confirmado (`default`):** tinta cheia. Marca o que o usuário confirmou ou manteve.
- **IA (`ai`):** borda tracejada em cobalto sobre cobalto claro.
- **Viável ou válido (`success`), à espera (`warning`), inviável ou em conflito (`destructive`):** musgo, âmbar e vermelho.
- **Neutro (`secondary`, `outline`):** nome de um Ponto, tipo de Derivação, "Avaliação do Jev" (ou de quem julgou).

### Cards / Containers
- **Parte da coluna (`StepSection`):** sem cartão. Uma linha no topo separa da anterior. Com `attention`, vira um bloco em sinal claro com borda e ícone de alerta.
- **Aviso (`Callout`):** 8px de raio, 16px a 20px por dentro. Tons: `ai`, `neutral`, `waiting` (âmbar) e `danger` (sinal).
- **Cartão (`Card`):** folha com borda, 8px de raio e 24px por dentro, com a ação no rodapé, à direita. Só na Configuração.
- **Processo na lista:** folha com borda e 20px por dentro; no hover a borda vira tinta.
- **Carregamento:** `Skeleton` no formato do que vem, com um texto de estado para leitor de tela.
- **Carga que falhou (`LoadError`):** no lugar do que viria, a mensagem em vermelho de texto e, abaixo, o botão "Tentar de novo" (`outline`, `sm`). Vale para a lista de Processos, o Processo, o relatório e a Configuração.
- **Atualização que falhou (`StaleNotice`):** faixa em âmbar claro, com linha de âmbar no topo e canto reto, presa ao rodapé da janela na página do Processo. Aparece quando uma recarga falha com o Processo já na tela; o Processo e o que está nos campos ficam como estão. Traz o ícone de alerta, a frase "Não foi possível atualizar o Processo. A tela pode estar desatualizada; o que você escreveu continua nos campos." e o botão "Tentar de novo" (`outline`, `sm`). A página tenta de novo sozinha a cada 10 segundos, e a faixa some quando a atualização volta.

### Inputs / Fields
- **Style:** fundo branco, borda de campo, 7px de raio, 40px de altura, texto de 17px. A área de texto cresce com o conteúdo.
- **Focus:** borda em cobalto e anel de 3px em cobalto a 50%.
- **Error / Disabled:** borda em vermelho; desabilitado a 50% de opacidade. O texto do usuário fica no campo quando o salvamento falha.
- **Select (`NativeSelect`):** o select do navegador com o estilo dos campos, texto de 16px e a seta do Lucide. Tem a largura do conteúdo ao lado de um botão e a largura toda num formulário. Texto que não cabe termina em reticências.
- **Modelo da CLI:** cada opção traz o nome e o identificador ("Sonnet 5.5 · sonnet"). Abaixo do campo, em 14px, a quantidade de modelos e a data da última sincronização. Um modelo salvo que a CLI não listou continua selecionado, marcado "(fora da lista)", com o aviso em vermelho.
- **Avaliador:** o modelo é texto, não campo, porque vem do `.env.local`. Sem credencial, o rádio fica desabilitado e a linha diz quais variáveis definir. O resultado do teste aparece na própria linha: em musgo quando responde, em `danger` quando falha.
- **Alternativas:** rádio e caixa de seleção ficam dentro de uma linha clicável branca. Marcada, ela ganha borda sólida em cobalto e fundo cobalto claro.

### Navigation
- **Blocos P·R·O·B·E (`StageTiles`):** quadrados de 32px com a letra, na lista de Processos. Seguem a Regra do Estado da Etapa.
- **Faixa estreita:** cinco botões de 44px. A coluna aberta ganha um anel em tinta; uma Etapa que pede revisão ganha um ponto em sinal.
- **Perguntas do Bloco:** botões numerados de 40px. Cobalto é a atual, tinta é a respondida e folha é a que falta. Rascunho não salvo tem um ponto âmbar.

### Páginas de erro
Duas páginas no formato da Configuração: a barra do topo, a grade de papel e uma coluna de até 48rem com o título em Headline, uma frase e as ações.
- **Rota desconhecida:** "Página não encontrada", com o botão principal "Ver os Processos".
- **Erro ao desenhar a página:** "Não foi possível mostrar esta página", com o botão principal "Recarregar a página" e "Ver os Processos" em `ghost`. Entra no lugar da tela que falhou; trocar de endereço tenta desenhar de novo.

### Lombada e coluna aberta
A lombada é um botão. Ao abrir, troca de lugar com o painel da mesma Etapa, e os dois compartilham o nome da transição. A Etapa à frente fica desabilitada e diz quando abre ("Abre depois da Etapa O"). Se já tem Respostas herdadas, pode ser aberta. A Etapa confirmada que precisa ser revista mostra "Pede revisão"; na lombada estreita, só o ícone, com o texto para leitor de tela.

O cabeçalho da coluna atual traz a letra, o nome, um traço por Ponto (branco cheio no que já foi fechado, branco a 30% no aberto), a contagem em texto e o botão do próximo passo. Numa Etapa consultada, o botão volta para a atual.

### Barra de distribuição do avaliador
Barra de 8px com três partes: sim, não e insuficiente. Abaixo, a legenda com as três porcentagens. Acima, a resposta em texto e a confiança. Os valores aparecem como vieram, altos ou baixos. Se o avaliador falhou, não há barra: aparecem o motivo e o que o usuário pode fazer.

### A IA
Toda sugestão aparece em fundo cobalto claro, com borda tracejada em cobalto e o Badge que a identifica. Enquanto a IA trabalha, a faixa `AiWorking` mostra o mesmo tracejado em movimento e uma frase com o que está sendo feito. Na Matriz qualitativa, a coluna sugerida leva o fundo e o Badge.

### A voz do usuário
O que vale está em tinta: Badge "Confirmado", a Escolha em bloco de tinta, a Pergunta respondida e a coluna da Etapa confirmada. Uma Opção inviável fica riscada na matriz e no quadro finalizado, com a Restrição violada por perto. Na lombada, aparece só riscada.

### Named Rules
**Regra das Três Vozes.** A IA é sempre tracejada em cobalto. O avaliador é sempre uma barra de distribuição, com a confiança em texto. O usuário é sempre tinta cheia. Uma sugestão aceita perde o tracejado. A única exceção da tinta é a Escolha no quadro finalizado, em cobalto cheio.

## Do's and Don'ts

### Do:
- **Do:** mostre o estado de uma Etapa com tinta (confirmada), cobalto (atual) ou papel (à frente), e repita o estado em texto visível ou para leitor de tela.
- **Do:** use `Callout tone="ai"` e `Badge variant="ai"` em toda sugestão da IA, e `AiWorking` enquanto ela trabalha.
- **Do:** mostre o julgamento do avaliador com `DistributionBar`, informando em `yesIs` se o "sim" é boa ou má notícia.
- **Do:** ponha primeiro na coluna o que bloqueia e, em seguida, o que `nextStep` pede.
- **Do:** dê o mesmo peso (`outline`, `sm`) às respostas possíveis quando o avaliador não tem certeza.
- **Do:** reduza as lombadas à letra (4.5rem) quando o conteúdo precisar da largura, e mantenha o nome no `aria-label`.
- **Do:** mantenha montados os painéis fechados, para não perder o que está nos campos.
- **Do:** dê a toda animação nova um comportamento para `prefers-reduced-motion`.

### Don't:
- **Don't:** use borda tracejada em cobalto em algo que não veio da IA.
- **Don't:** apresente como tinta cheia uma sugestão que o usuário ainda não confirmou.
- **Don't:** esconda a confiança baixa nem troque a barra do avaliador por um selo de certo ou errado.
- **Don't:** indique estado só pela cor.
- **Don't:** use texto menor que 14px nem trate `text-sm` como 14px.
- **Don't:** ponha a grade de papel atrás do trabalho da coluna aberta.
- **Don't:** acrescente sombra a cartões, botões ou colunas.
- **Don't:** transforme o quadro numa pilha única de cartões nem num stepper decorativo.
