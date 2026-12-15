# PROBE

Aplicação de apoio à tomada de decisão que conduz o usuário pelas etapas do framework PROBE (Problema, Restrições, Opções, Balanceamento, Execução), da descrição de um problema até uma decisão confirmada.

O código usa o nome em inglês indicado em _Code_ para cada termo; não invente sinônimos.

## Processo

**Processo**:
Percurso completo de um problema pelo PROBE, da descrição inicial até a Finalização. É a unidade que se abre, se retoma e se finaliza.
_Code_: `Process`
_Avoid_: Chat, conversa, decisão, sessão

**Descrição original**:
Texto com que o usuário descreveu o problema ao criar o Processo, preservado exatamente como digitado.
_Code_: `originalDescription`
_Avoid_: Enunciado, prompt, descrição inicial

**Enunciado do problema**:
Formulação do problema que o usuário confirmou: a proposta da IA como veio, corrigida por ele, ou escrita sem proposta. Só existe depois da Confirmação; a Descrição original continua preservada.
_Code_: `ProblemStatement`
_Avoid_: Problema estabelecido, descrição refinada

**Conversa**:
Registro das mensagens trocadas dentro de um Processo; cada Processo tem exatamente uma.
_Code_: `Conversation`
_Avoid_: Chat, histórico

**Etapa**:
Uma das cinco fases do PROBE (P, R, O, B, E) pelas quais um Processo passa.
_Code_: `Stage`
_Avoid_: Fase, passo

**Ponto da etapa**:
Item fixo do conteúdo do framework que uma Etapa precisa cobrir, como "problema real versus sintoma" em P. A lista de Pontos é mantida pela aplicação, não pela IA.
_Code_: `StagePoint`
_Avoid_: Requisito da etapa, critério, checklist

**Revisão final**:
Apresentação consolidada de problema, restrições, Escolha, concessões e plano, feita antes da Finalização, com o relatório como ficaria congelado e o que ainda impede finalizar. Abre com a Confirmação da Etapa E; até a Finalização, o plano e a Escolha ainda podem ser revistos.
_Code_: `FinalReview` (o que impede: `FinalizationBlocker`; a identidade do que foi apresentado: `fingerprint`)

**Finalização**:
Confirmação explícita do usuário que congela o Processo e produz a Decisão e o relatório. Refere-se à Revisão final que o usuário viu: se algo mudou desde a apresentação, ou se resta Pendência aberta, Reavaliação ou Conflito sem decisão, ela é recusada.
_Code_: `Finalization` (o que congela: `ConfirmedSet` e `Report`)
_Avoid_: Conclusão, encerramento, fechamento

**Aberto**:
Estado de um Processo desde a criação até a Finalização; só um Processo aberto aceita mudanças.
_Code_: `open`
_Avoid_: Ativo, em andamento, pendente

**Finalizado**:
Estado terminal de um Processo após a Finalização; um Processo finalizado é somente leitura.
_Code_: `finalized`
_Avoid_: Concluído, encerrado, fechado

## IA

**Solicitação à IA**:
Pedido de uma operação à IA dentro de um Processo, como refinar o Enunciado do problema. Registra suas Tentativas; o estado da Solicitação é o da Tentativa mais recente.
_Code_: `AiRequest`
_Avoid_: Chamada, job, prompt

**Tentativa**:
Cada execução de uma Solicitação à IA, com estado, CLI, modelo e consumo quando a CLI o informa. Uma nova Tentativa só é aberta pelo usuário e nunca depois de uma que trouxe resultado; ela segue com a CLI da anterior, a menos que o usuário escolha outra.
_Code_: `Attempt`
_Avoid_: Retry, execução, chamada

**CLI**:
Programa de linha de comando de um provedor de IA que o executor chama, com a conta autenticada nela no host: Claude Code (`claude`), Codex (`codex`), Grok (`grok`) ou Gemini pelo `agy`. A escolhida na configuração atende as novas Solicitações, com o modelo escolhido para ela; trocar de CLI depois de uma falha é sempre escolha do usuário, nunca automática.
_Code_: `Cli` (`claude`, `codex`, `grok`, `agy`)
_Avoid_: LLM, agente

**Catálogo de modelos**:
Modelos que uma CLI informou oferecer à conta autenticada, na última sincronização que deu certo. Só muda quando o usuário sincroniza, o que não gera nada nem troca o modelo já escolhido; se a CLI falhar, vale o anterior.
_Code_: `ModelCatalog`
_Avoid_: Lista de LLMs, cache de modelos

## Perguntas e respostas

**Pergunta**:
Pedido de informação ao usuário dentro de um Processo, formulado pela IA a partir do estado do Processo, servindo a um ou mais Pontos da etapa.
_Code_: `Question`
_Avoid_: Questão

**Bloco**:
Conjunto de Perguntas que a IA gera de uma vez para um ou mais Pontos da etapa atual. Fica estável depois de apresentado; Perguntas novas vão para um Bloco novo. A Solicitação de um Bloco é da Etapa em que foi pedida: só aceita nova Tentativa enquanto essa Etapa é a atual e tem Ponto aberto, e, confirmada a Etapa, fica como terminou, sem segurar os Blocos da seguinte. A Confirmação da Etapa espera o Bloco que a IA ainda está gerando.
_Code_: `Block` (a Solicitação: `BlockRequest`)
_Avoid_: Grupo, seção, página

**Alternativa de resposta**:
Cada resposta possível que a IA oferece numa Pergunta de alternativa única ou múltipla. Não tem relação com Opção.
_Code_: `choice`
_Avoid_: Opção, escolha, item

**Reformulação**:
Pergunta nova, num Bloco novo, que refaz uma Pergunta já apresentada (por exemplo, cuja resposta ficou ambígua). Fica ligada à original; a resposta dada à original continua associada ao texto que o usuário viu.
_Code_: `reformulates`
_Avoid_: Edição da pergunta, nova versão da pergunta

**Síntese do Bloco**:
Resumo, feito pela IA, do que as respostas de um Bloco dizem, com a sugestão de quais Pontos da etapa ainda abertos elas cobrem. É sugestão até a Confirmação da síntese de bloco, que confirma em conjunto as respostas do Bloco (até lá provisórias) e os Pontos que o usuário dá por cobertos.
_Code_: `synthesis` (`SynthesisProposal`, `ConfirmedSynthesis`)
_Avoid_: Resumo do bloco, conclusão do bloco

**Ponto coberto**:
Ponto da etapa que o usuário confirmou como respondido, na Confirmação da síntese de um Bloco. Sugestão da IA não cobre nada sozinha.
_Code_: `covered`

**Ponto inaplicável**:
Ponto da etapa que o usuário declarou não se aplicar ao caso, com justificativa obrigatória.
_Code_: `inapplicable`
_Avoid_: Ponto ignorado, ponto pulado

**Ausência registrada**:
Registro explícito do usuário de que não há o que um Ponto da etapa pede, como prazo ou pessoas, recursos e sistemas envolvidos. Conta como cobertura do Ponto, sem Bloco nem justificativa, e só existe nos Pontos que a admitem.
_Code_: `absent`
_Avoid_: Ponto vazio, sem prazo implícito

**Resposta ambígua**:
Resposta que a IA, ao sintetizar o Bloco, apontou como possível de entender de mais de um jeito. É sugestão: serve de candidata a Reformulação num Bloco novo, até ganhar uma.
_Code_: `ambiguousAnswers`

**Informação desconhecida**:
Registro explícito do usuário de que não sabe o que uma Pergunta pede. Abre uma Pendência de informação desconhecida, resolvida pela resposta que chegar depois.
_Code_: `unknown` (Pendência `unknown_information`)
_Avoid_: Sem resposta, pulada

**Resumo do entendimento**:
Visão consultável, a qualquer momento, do que o Processo já estabeleceu: enunciado, Pontos, sínteses confirmadas, respostas que valem e Pendências abertas. É montado do que está gravado, sem chamar a IA.
_Code_: `Understanding`

**Rascunho**:
O que o usuário preencheu numa Pergunta e ainda não salvou como Versão, completo ou não; guarda a Versão sobre a qual a alteração começou.
_Code_: `AnswerDraft`

**Resposta herdada**:
Resposta copiada de outro Processo num Desdobramento, escolhida pelo usuário entre as que valiam na Finalização da origem. Chega num Bloco de Respostas herdadas, provisória, e só vale no Processo novo depois de reconfirmada pela Confirmação da síntese desse Bloco; até lá, pode ser alterada.
_Code_: `InheritedAnswer` (o Bloco: `inherited`)
_Avoid_: Fato herdado, resposta importada

**Versão**:
Cada estado registrado de uma resposta; alterar uma resposta cria uma nova Versão e preserva a anterior.
_Code_: `AnswerVersion`
_Avoid_: Revisão, edição

**Avaliador**:
Modelo de julgamento externo que faz as Avaliações: o Jev (TypeSafe), o Clef (Cloudflare) ou o Decisions (OpenAI). Um deles é o ativo, escolhido pelo usuário na configuração, e faz as próximas Avaliações; nenhuma falha o troca. Todos recebem a mesma rubrica e seguem o mesmo limite de confiança.
_Code_: `Assessor`
_Avoid_: Juiz, Jev (quando vale para qualquer um), IA, provedor

**Avaliação**:
Julgamento estruturado de um avaliador sobre o estado do Processo, como cobertura de um Ponto, violação de Restrição por uma Opção, impacto de uma nova Versão ou conflito entre respostas. Guarda qual avaliador e qual modelo a fizeram. Informa o usuário, nunca confirma nada.
_Code_: `Assessment`
_Avoid_: Julgamento, questão, análise

**Confirmação**:
Ato do usuário que dá algo por estabelecido: enunciado do problema, síntese de bloco, Etapa, Escolha ou Finalização.
_Code_: `Confirmation`
_Avoid_: Conclusão, aprovação, validação

**Reavaliação**:
Revisão de uma Confirmação (síntese de bloco ou Etapa) que dependia de algo que mudou: uma Versão já superada ou uma Restrição revista. Abre-se com a mudança e passa pela Avaliação de impacto; termina quando a Confirmação passa a sustentar a mudança (sem impacto, mantida pelo usuário ou reconfirmada). Enquanto não termina, bloqueia a Confirmação da Etapa da Pergunta (na Revisão de Restrição, a da Etapa revista) e das seguintes; com impacto, vira Pendência de reavaliação.
_Code_: `Reassessment` (de uma Revisão de Restrição: `ConstraintReassessment`; a Avaliação: `ImpactAssessment`)
_Avoid_: Revalidação, invalidação

**Conflito**:
Duas respostas confirmadas que não podem valer ao mesmo tempo, como um prazo de duas semanas e uma dependência obrigatória de uma integração que só fica disponível em um mês. Uma Preferência não atendida não é conflito. Quando respostas passam a confirmadas (pela síntese do Bloco ou depois de uma mudança), o avaliador julga cada par que elas formam entre si e com as respostas já confirmadas; um `yes` confiante abre a Pendência de conflito, e um julgamento incerto ou uma falha do avaliador deixam a decisão com o usuário, que abre a Pendência ou descarta o conflito. Enquanto não há decisão, a Confirmação da Etapa das respostas e das seguintes espera.
_Code_: `ConflictPair` (a verificação que reúne os pares das respostas recém-confirmadas: `ConflictCheck`; a Avaliação: `ConflictAssessment`)
_Avoid_: Contradição, inconsistência

**Pergunta de resolução**:
Pergunta que a IA formula para o usuário resolver uma Pendência de conflito: se há alternativa provisória, se algo deve ser revisto ou se algo foi mal entendido. Orienta; a Pendência se resolve pelo que o usuário fizer, não pela resposta a ela. Não é uma Pergunta de Bloco.
_Code_: `ResolutionQuestion`
_Avoid_: Pergunta de conflito

**Pendência**:
Impedimento visível que bloqueia as Confirmações que dependem dele, por um de três motivos: reavaliação (depende de Versão superada ou de Restrição revista), conflito (respostas incompatíveis) ou informação desconhecida. A de reavaliação nasce de uma Avaliação de impacto e se resolve reconfirmando a Confirmação afetada (numa síntese de bloco, com o texto corrigido, se preciso) ou corrigindo a resposta com uma Versão nova. A de conflito nasce de uma Avaliação de conflito, liga as duas respostas, traz a pergunta de resolução que a IA formula e se resolve com uma Versão nova de uma das respostas, uma Revisão de Restrição ou um esclarecimento do usuário, que passa a ir como contexto às Avaliações de conflito e às perguntas de resolução seguintes. A de reavaliação de uma Revisão de Restrição não fica numa Pergunta, e sim na Confirmação da Etapa afetada.
_Code_: `Pendency` (motivos `unknown_information`, `reassessment` e `conflict`; resolução `answered`, `reconfirmed`, `corrected`, `clarified` ou `constraint_revised`)
_Avoid_: Bloqueio, alerta, issue

## Restrições e opções

**Restrição**:
Condição inegociável do problema; elimina as Opções que a violam e não pode ser compensada por vantagens em outra dimensão. O usuário a registra na Etapa R como item próprio do Processo, com escopo e unidade quando se aplicam; retirada, deixa de valer e fica no histórico. Depois da Etapa R, só muda por uma Revisão de Restrição.
_Code_: `Constraint`
_Avoid_: Restrição inegociável, requisito, condição

**Revisão de Restrição**:
Mudança explícita de uma Restrição em vigor: o usuário a retira e, se houver, registra a que a substitui (uma Restrição nova ou uma Preferência), com uma nota; as duas ficam no histórico. Vale em qualquer Etapa a partir de R, como resolução de uma Pendência de conflito ou avulsa, depois da Etapa R. Cada Confirmação de Etapa que sustentava a Restrição passa pela Avaliação de impacto, numa Reavaliação.
_Code_: `ConstraintRevision`
_Avoid_: Edição de Restrição, afrouxamento

**Preferência**:
Condição desejável, mas negociável, que pesa no Balanceamento sem eliminar Opções. Registrada na Etapa R como item próprio, distinto das Restrições, com a mesma forma.
_Code_: `Preference`
_Avoid_: Restrição negociável, desejo, critério

**Opção**:
Caminho concreto considerado para resolver o problema, inclusive eliminá-lo ou resolvê-lo manualmente. É item próprio do Processo, registrado na Etapa O: proposto pela IA, como sugestão até o usuário aceitá-lo (como veio ou editado) ou descartá-lo, ou acrescentado pelo próprio usuário. Aceita, não se edita; descartada, fica no histórico.
_Code_: `Option` (origem `ai` ou `user`; estado `suggested`, `accepted` ou `discarded`; a proposta da IA: `OptionProposal`)
_Avoid_: Alternativa, solução, proposta

**Opção inviável**:
Opção aceita que viola uma Restrição em vigor, segundo o avaliador (com confiança) ou segundo o usuário, quando o avaliador não teve certeza ou não respondeu. Nenhuma vantagem em outra dimensão a compensa; só uma Revisão de Restrição a devolve. A Etapa O só se confirma com pelo menos uma Opção viável: sem nenhuma, a aplicação mostra os impedimentos e oferece novas Opções ou a revisão de Restrições.
_Code_: `viability` (`viable`, `inviable`, `undecided`); cada par: `OptionConstraintPair`, avaliado numa `OptionCheck` (a Avaliação: `OptionAssessment`)
_Avoid_: Opção eliminada, opção descartada

**Matriz qualitativa**:
Comparação das Opções aceitas na Etapa B, uma linha por Opção: atendimento às Restrições (dos pares Opção × Restrição, nunca da IA nem do usuário), ganhos, perdas, esforço, escala, manutenção e reversibilidade, em texto, sem nota nem peso. Cada linha é do usuário: escrita por ele ou aceita, como veio ou editada, da que uma Recomendação sugeriu; reescrevê-la guarda a anterior no histórico. Uma Opção inviável aparece como tal.
_Code_: `ComparisonMatrix` (cada linha: `ComparisonMatrixRow`; o que o usuário gravou nela: `OptionComparison`)
_Avoid_: Pontuação, ranking, tabela de pesos

**Recomendação**:
Sugestão da IA a favor de uma Opção viável, com a justificativa e a linha da Matriz qualitativa que ela sugere para cada Opção viável; nunca se torna Escolha sem ato do usuário. Pedida pelo usuário na Etapa B, quantas vezes quiser; as anteriores ficam no histórico.
_Code_: `Recommendation`
_Avoid_: Sugestão de escolha, decisão da IA

**Escolha**:
Opção viável selecionada pelo usuário, da Etapa B em diante, com o motivo de descarte de cada outra Opção viável (as inviáveis já estão descartadas pela Restrição que violam). Continua revisável enquanto o Processo estiver aberto: trocar de Escolha registra uma nova e a anterior fica no histórico. É o que cobre o Ponto "Escolha com os motivos dos descartes" (estado `chosen` do Ponto, distinto do coberto por Bloco), que nenhum Bloco cobre; se a Opção escolhida deixa de ser viável (por uma Revisão de Restrição), a Confirmação da Etapa B espera uma nova Escolha.
_Code_: `ChosenOption` (cada descarte: `ChoiceDiscard`)
_Avoid_: Seleção, decisão

**Descarte**:
Opção viável que a Escolha deixou de lado, com o motivo. Não muda o estado da Opção; não confundir com a Opção descartada na Etapa O.
_Code_: `ChoiceDiscard`
_Avoid_: Rejeição, eliminação

**Plano de execução**:
O que o usuário escreve na Etapa E para executar a Escolha: o primeiro passo concreto, como reconhecer sucesso e o plano B, um elemento por Ponto de E. Cada elemento cobre o seu Ponto (estado `planned`), que nenhum Bloco cobre e ninguém declara inaplicável; os Blocos de E perguntam sobre os Pontos ainda sem elemento, a partir da Escolha e das Restrições. Reescrever um elemento guarda o anterior no histórico. Os três são obrigatórios para confirmar E; depois da Confirmação de E, o Processo está pronto para a Revisão final, e o plano e a Escolha só mudam nela, até a Finalização.
_Code_: `ExecutionPlan` (cada elemento: `ExecutionPlanElement`, `first_step`, `success_criteria`, `plan_b`)
_Avoid_: Plano de ação, próximos passos

**Avaliação de compatibilidade**:
Avaliação sobre se um elemento do Plano de execução é compatível com a Escolha em vigor, pedida ao gravar o elemento. Só `yes` confiante o dá por compatível; com `no`, `insufficient` ou confiança baixa, o usuário reescreve o elemento ou o mantém com justificativa, e com o avaliador em falha tenta de novo ou o mantém sem Avaliação. Uma troca de Escolha a desatualiza.
_Code_: `PlanAssessment` (estado do elemento: `PlanCompatibilityStatus`; a decisão do usuário: `PlanDecision`)
_Avoid_: Validação do plano

**Decisão**:
Escolha e plano de execução congelados pela Finalização.
_Code_: `Decision`
_Avoid_: Resultado, conclusão

## Derivações

**Derivação**:
Processo novo criado a partir de um Processo finalizado, que permanece intacto e identificado como origem.
_Code_: `Derivation`
_Avoid_: Branch, fork, cópia

**Reconsideração**:
Derivação que reabre uma Decisão para revisá-la: um Processo novo, aberto, com a cópia de tudo o que a origem registrou (respostas, Confirmações, Escolha, plano e o histórico deles). As Confirmações herdadas valem até uma mudança, que passa pela Avaliação de impacto; a Finalização segue as regras de qualquer Processo.
_Code_: `Reconsideration` (cada registro copiado: `derivation_copies`; o conjunto confirmado da origem, pelos ids das cópias: `inheritedSet`)
_Avoid_: Revisão de decisão, reabertura

**Mudança em relação à origem**:
O que, numa Derivação, deixou de valer como a origem confirmou: uma resposta com outro conteúdo, uma Restrição ou Preferência retirada ou acrescentada, outra Escolha, um elemento do plano reescrito. Lida contra o conjunto confirmado da origem, sem chamar a IA, e congelada no relatório pela Finalização.
_Code_: `OriginChange`
_Avoid_: Diff, diferença

**Desdobramento**:
Derivação que estabelece um problema novo, herdando apenas o contexto selecionado da origem e percorrendo o PROBE completo. Nasce aberto, na Etapa P, com a descrição do problema novo; herda as respostas que o usuário escolheu, como Respostas herdadas, e a Decisão da origem só como contexto, nunca como resposta.
_Code_: `Spinoff` (a Decisão da origem: `originDecision`)
_Avoid_: Problema relacionado, subprocesso
