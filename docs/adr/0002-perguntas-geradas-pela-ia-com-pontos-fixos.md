# Perguntas geradas pela IA; cumprimento garantido por Pontos da etapa fixos

Não existe catálogo de Perguntas do framework. A IA formula todas as Perguntas a partir do estado do Processo. Para que o cumprimento do PROBE não dependa de um prompt, cada Etapa tem uma lista fixa e versionada de Pontos da etapa, mantida pela aplicação. Cada Pergunta declara qual Ponto serve. Uma Etapa só pode ser confirmada quando cada Ponto estiver coberto ou declarado inaplicável com justificativa: a IA sugere a cobertura, o Jev avalia e o usuário confirma. Discordância entre IA e Jev, ou Jev indisponível, não bloqueia; a Confirmação registra a justificativa ou a ausência de Avaliação.

## Considered Options

- Catálogo fixo de Perguntas por Etapa (com Perguntas de esclarecimento opcionais da IA): relações conhecidas de antemão e etapa verificável sem IA, mas conversa rígida. Rejeitado em favor de Perguntas adaptadas a cada problema.

## Consequences

Relações entre Perguntas só existem depois que as Perguntas são geradas; não há relações "explícitas do framework". Uma Pergunta é imutável depois de apresentada: uma reformulação é uma Pergunta nova, ligada à anterior.

## Adendo (PRB-22): Ausência registrada

Nos Pontos em que "não há" é uma resposta (prazo, sistemas e APIs envolvidos, na Etapa R), o usuário pode registrar explicitamente a ausência. A Ausência registrada conta como cobertura do Ponto sem passar por um Bloco: como o Ponto inaplicável, é uma declaração do usuário, sem resposta para a IA sugerir nem para o Jev avaliar. Quais Pontos admitem ausência é decidido na lista de Pontos da etapa, pela aplicação.

## Adendo: versão 2 da lista

O PROBE serve a decisões de qualquer tipo, e "Sistemas e APIs envolvidos" só fazia sentido nas técnicas. Na versão 2, esse Ponto da Etapa R passa a ser "Pessoas, recursos e sistemas envolvidos", com a mesma chave (`systems_and_apis`): a chave identifica o Ponto no banco e não muda entre versões. Os Processos novos usam a versão 2. Os já criados seguem a versão 1, assim como as Reconsiderações e os Desdobramentos deles, que herdam a lista da origem.
