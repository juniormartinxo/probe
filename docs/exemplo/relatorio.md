# Relatório da Decisão

*Finalizado em 11/12/2026, 14:18.*

## Resumo da Decisão

O atendimento aos clientes é feito por e-mail e WhatsApp, com cada atendente cuidando da própria caixa e sem uma fila única. Cerca de um em cada dez pedidos fica sem dono, a primeira resposta passa de um dia útil nos dois canais e dois dos cinco maiores clientes reclamaram na última renovação. É preciso decidir como organizar a entrada, a distribuição e o acompanhamento dos pedidos de suporte.

**Escolha:**\
Contratar um help desk pronto para centralizar o e-mail suporte@ e distribuir os pedidos automaticamente.

- Criar uma central de ajuda com respostas para dúvidas repetidas, como segunda via de boleto, redefinição de senha e status de entrega.: Reduz parte do volume, mas não dá dono aos cerca de 80% dos pedidos que sobram. Pode vir depois, como complemento.
- Registrar cada pedido de e-mail ou WhatsApp em uma planilha compartilhada e definir uma escala diária de triagem entre os três atendentes.: Custa uma hora por dia de cada atendente e vira gargalo justamente nos picos, com o volume crescendo 40%.

* Primeiro passo concreto: Segunda, 4 de janeiro: abrir o teste gratuito do help desk, ligar o encaminhamento do suporte@ e importar os últimos 12 meses do Gmail. Na mesma semana, definir a escala diária de quem cuida do WhatsApp e registra como ticket o que não resolver na hora.
* Como reconhecer sucesso: Até 29 de janeiro, nenhum pedido sem responsável no help desk e primeira resposta abaixo de 4 horas úteis em 80% dos pedidos de e-mail, medida pelo relatório da própria ferramenta durante duas semanas seguidas.
* Plano B: Se em duas semanas a primeira resposta não cair, voltar o e-mail para o Gmail, que manteve cópia de tudo, e adotar a planilha compartilhada com escala de triagem até a API do WhatsApp sair em março.

## Problema

**Descrição original:**\
Nosso suporte atende os clientes por e-mail e por WhatsApp, cada atendente na sua caixa, sem fila única. Pedidos se perdem, a primeira resposta já passa de um dia útil e dois clientes grandes reclamaram na última renovação. Preciso decidir como organizar o atendimento.

**Enunciado confirmado:**\
O atendimento aos clientes é feito por e-mail e WhatsApp, com cada atendente cuidando da própria caixa e sem uma fila única. Cerca de um em cada dez pedidos fica sem dono, a primeira resposta passa de um dia útil nos dois canais e dois dos cinco maiores clientes reclamaram na última renovação. É preciso decidir como organizar a entrada, a distribuição e o acompanhamento dos pedidos de suporte.

## Restrições

- O custo total da solução não pode passar de R$ 1.500 por mês (escopo: ferramentas e serviços de atendimento · unidade: reais por mês)
- A solução tem que funcionar com os três atendentes atuais, sem contratação neste trimestre
- Nenhum histórico de conversa com cliente pode ser perdido na mudança

## Preferências

- Manter o número de WhatsApp que os clientes já conhecem
- Ter relatório de tempo de primeira resposta
- Ferramenta com interface em português

## Registro por Etapa

### Etapa P · Problema · confirmada em 11/12/2026, 14:10

- Problema real versus sintoma: coberto
- Consequência de não resolver: coberto
- Motivo da urgência: coberto

#### Bloco 1

- 1.1 O que você considera ser o problema de fato no atendimento, além dos pedidos sem dono e das respostas demoradas?\
  Ninguém é dono do pedido quando ele chega. Cada atendente vê só a própria caixa, então não dá para saber o que está aberto, há quanto tempo e com quem. Pedido perdido e demora são sintomas dessa falta de fila única e de responsável. (confirmada)
- 1.2 Se esse problema continuar, qual consequência você espera para os clientes ou para a empresa?\
  Os dois clientes que reclamaram somam perto de 30% da receita recorrente. Se o atendimento continuar assim, o risco é perder pelo menos um deles na próxima renovação, e o time segue gastando tempo procurando pedido em vez de resolver. (confirmada)
- 1.3 O que torna necessário decidir como organizar o atendimento agora?\
  As renovações dos maiores contratos começam em março de 2027, e o volume de pedidos cresceu cerca de 40% no último semestre com o mesmo time de três atendentes. (confirmada)

**Síntese:**\
Você considera que o problema de fato é não haver um responsável definido nem uma visão compartilhada dos pedidos: cada atendente vê apenas a própria caixa, então não é possível saber o que está aberto, há quanto tempo ou com quem. Pedidos perdidos e respostas demoradas são sintomas. Se isso continuar, há risco de perder pelo menos um dos dois clientes que reclamaram — juntos, perto de 30% da receita recorrente — na próxima renovação, e o time continuará gastando tempo procurando pedidos em vez de resolvê-los. A decisão é necessária agora porque as renovações dos maiores contratos começam em março de 2027, enquanto o volume de pedidos cresceu cerca de 40% no último semestre sem aumento no time de três atendentes.

### Etapa R · Restrições · confirmada em 11/12/2026, 14:13

- Prazo: coberto
- Sistemas e APIs envolvidos: coberto
- Restrições distinguidas das Preferências: coberto

#### Bloco 2

- 2.1 Existe uma data limite para a nova organização do atendimento estar pronta? Se sim, qual data e a que ela se aplica?\
  Sim. A nova organização precisa estar rodando nos dois canais, e-mail e WhatsApp, até 29 de janeiro de 2027, um mês antes de começarem as renovações de março. (confirmada)
- 2.2 Quais sistemas, ferramentas ou APIs o atendimento precisa envolver ou integrar, se houver?\
  O Gmail do Google Workspace (caixa suporte@), o WhatsApp e o HubSpot, de onde vem o cadastro dos clientes. A API oficial do WhatsApp Business só é aprovada em março de 2027, mas ela não é obrigatória para o prazo de janeiro: até lá o WhatsApp pode operar pelo aplicativo WhatsApp Business, no número atual, com os aparelhos dos três atendentes vinculados. (confirmada)
- 2.3 Que condições sobre prazo, sistemas ou outros aspectos da organização do atendimento são inegociáveis e eliminariam uma opção?\
  O custo total não pode passar de R$ 1.500 por mês. Não há contratação neste trimestre: tem que funcionar com os três atendentes atuais. E nenhum histórico de conversa com cliente pode ser perdido na mudança. (confirmada)
- 2.4 Que características seriam desejáveis na organização do atendimento, mas poderiam ser negociadas se necessário?\
  Manter o número de WhatsApp que os clientes já conhecem, ter relatório de tempo de primeira resposta e uma ferramenta com interface em português. (confirmada)

**Síntese:**\
A nova organização precisa estar funcionando no e-mail e no WhatsApp até 29 de janeiro de 2027, antes do início das renovações em março. O atendimento envolve o Gmail do Google Workspace na caixa suporte@, o WhatsApp e o HubSpot para cadastro de clientes. A API oficial do WhatsApp Business só será aprovada em março de 2027 e não é obrigatória para o prazo de janeiro: até lá o WhatsApp opera pelo aplicativo WhatsApp Business, no número atual, com os aparelhos dos três atendentes vinculados. As condições inegociáveis são custo de até R$ 1.500 por mês, operação com os três atendentes atuais e preservação de todo o histórico de conversas. São desejáveis manter o número de WhatsApp atual, ter relatório do tempo de primeira resposta e usar uma ferramenta em português.

### Etapa O · Opções · confirmada em 11/12/2026, 14:15

- Possibilidade de eliminar o problema: coberto
- Solução mais simples (inclusive manual): coberto
- Alternativa 80/20: coberto
- Reversibilidade: coberto

#### Bloco 3

- 3.1 Que condições, se houver, fariam os pedidos deixarem de chegar pelos canais ou situações que hoje tornam difícil assumir a responsabilidade por eles?\
  Parte dos pedidos são dúvidas repetidas (segunda via de boleto, redefinição de senha, status de entrega). Uma central de ajuda com respostas prontas tiraria talvez 20% do volume, mas não elimina o problema: os pedidos que sobram continuam precisando de dono. (confirmada)
- 3.2 Qual é a forma mais simples que você considera viável para acompanhar todos os pedidos e saber quem está responsável por cada um, mesmo que parte do processo seja manual?\
  Uma planilha compartilhada em que todo pedido que chega, por e-mail ou WhatsApp, vira uma linha com cliente, data, responsável e situação, mais uma escala diária de quem faz a triagem. É manual, mas dá para começar na semana que vem. (confirmada)
- 3.3 Entre as mudanças que você considera possíveis, qual parece entregar a maior parte da melhora no acompanhamento dos pedidos com o menor esforço?\
  Contratar um help desk pronto, com caixa compartilhada para o e-mail suporte@ e distribuição automática. Resolve fila e responsável no e-mail, que é a maior parte do volume, em poucos dias; o WhatsApp entra na mesma ferramenta quando a API for aprovada. (confirmada)
- 3.4 Se você adotar essa forma mais simples de acompanhamento, quão fácil seria desfazê-la ou voltar ao processo atual caso não funcione?\
  Muito fácil: a planilha não mexe nas caixas de e-mail nem no WhatsApp. Se não funcionar, é só parar de preencher, e nenhum histórico se perde. (confirmada)

**Síntese:**\
As dúvidas repetidas, como segunda via de boleto, redefinição de senha e status de entrega, poderiam representar cerca de 20% menos pedidos com uma central de ajuda, mas os pedidos restantes ainda precisariam de um responsável. Como forma simples de acompanhar todos os pedidos, foi proposta uma planilha compartilhada preenchida manualmente, com cliente, data, responsável e situação, junto de uma escala diária de triagem, que poderia começar na semana que vem. Para obter a maior parte da melhora com pouco esforço, foi apontado um help desk pronto com caixa compartilhada e distribuição automática para o e-mail; o WhatsApp entraria na mesma ferramenta quando a API fosse aprovada. A planilha seria fácil de abandonar sem alterar as caixas ou perder histórico.

#### Bloco 4

- 4.1 Se o help desk não funcionar como esperado, quão fácil seria voltar ao processo atual, considerando a importação do histórico do Gmail e o atendimento pelo aplicativo WhatsApp Business até a API ser aprovada?\
  Fácil nas primeiras semanas: o Gmail continua recebendo cópia de tudo, então basta desligar o encaminhamento para o help desk e voltar às caixas. O plano é mensal, sem fidelidade. O que se perde ao voltar são as atribuições e os relatórios criados lá dentro; as conversas ficam no Gmail. (confirmada)
- 4.2 Se a contratação de um quarto atendente fosse considerada, quão fácil seria desfazê-la caso não funcionasse?\
  Difícil e caro: desfazer uma contratação envolve rescisão e semanas de treinamento perdidas. É a menos reversível das opções, além de violar a Restrição. (confirmada)

**Síntese:**\
O help desk parece fácil de abandonar nas primeiras semanas: o Gmail continuaria recebendo cópias, o plano seria mensal e as conversas permaneceriam no Gmail. Ao voltar, seriam perdidas as atribuições e os relatórios criados no help desk. Já desfazer a contratação de um quarto atendente seria difícil e caro, além de contrariar a restrição de não contratar neste trimestre.

### Etapa B · Balanceamento · confirmada em 11/12/2026, 14:17

- Ganhos e perdas: coberto
- Capacidade de escala: coberto
- Manutenção: coberto
- Escolha com os motivos dos descartes: coberto pela Escolha

#### Bloco 5

- 5.1 Na central de ajuda, o que você espera ganhar e perder com a redução de até 20% dos pedidos repetidos?\
  Ganha: menos pedidos repetidos, e a central cresce sem custo por atendimento. Perde: alguém precisa escrever e atualizar os artigos toda semana, e ela não resolve o dono dos 80% que sobram. (confirmada)
- 5.2 Na planilha e na escala diária, o que você espera ganhar e perder em acompanhamento e tempo de triagem à medida que o volume crescer?\
  Ganha visibilidade já na semana que vem, sem custo. Mas com 40% a mais de volume, registrar cada pedido à mão vira gargalo: a planilha fica desatualizada justo nos dias de pico, que é quando os pedidos se perdem. (confirmada)
- 5.3 Quanto esforço você prevê para manter a planilha completa e a escala de triagem funcionando no dia a dia?\
  Cerca de uma hora por dia de cada atendente só copiando pedido para a planilha, mais a disciplina de atualizar a situação. Na prática, depende de ninguém esquecer. (confirmada)
- 5.4 No help desk, que ganhos e perdas você prevê com a fila e a distribuição automáticas no e-mail, enquanto o WhatsApp continua no aplicativo até a API ser aprovada?\
  Ganha fila única, dono por pedido e relatório de primeira resposta no e-mail, que é uns 70% do volume. Perde: até março o WhatsApp fica fora da fila, com acompanhamento separado. Escala bem: o plano cresce por atendente. (confirmada)
- 5.5 Que esforço recorrente você prevê para manter o help desk e os pedidos de WhatsApp acompanhados até a integração pela API?\
  Pouco no help desk depois de configurado. Até a API, um atendente por dia fica responsável pelo WhatsApp e registra no help desk, como ticket manual, cada conversa que não resolver na hora. (confirmada)
- 5.6 Para o quarto atendente, que ganhos e perdas você prevê ao dedicar uma pessoa à triagem, considerando que a opção não atende à restrição de manter o time atual?\
  Ganharia uma pessoa só para triagem, mas custa um salário inteiro, leva semanas para treinar e viola a Restrição de não contratar. Fica registrada só como referência. (confirmada)

**Síntese:**\
A central de ajuda pode reduzir até 20% dos pedidos repetidos e crescer sem custo por atendimento, mas exige escrever e atualizar artigos toda semana e não atribui responsáveis aos demais pedidos. A planilha dá visibilidade rapidamente e não tem custo, porém o registro manual pode virar gargalo com o aumento de volume; mantê-la completa exigiria cerca de uma hora diária por atendente, além de disciplina para atualizar as situações. O help desk organiza o e-mail, que representa cerca de 70% do volume, com fila única, responsáveis e relatório de primeira resposta, e escala conforme o número de atendentes. Até março de 2027, o WhatsApp segue fora da fila e precisa de acompanhamento separado: um atendente por dia registraria manualmente como ticket as conversas não resolvidas na hora. Depois de configurado, o esforço recorrente do help desk é baixo. A contratação de um quarto atendente daria uma pessoa dedicada à triagem, mas custaria um salário inteiro, exigiria semanas de treinamento e violaria a restrição de manter a equipe atual; fica apenas como referência.

### Etapa E · Execução · confirmada em 11/12/2026, 14:18

- Primeiro passo concreto: coberto pelo plano
- Como reconhecer sucesso: coberto pelo plano
- Plano B: coberto pelo plano

## Opções

- Criar uma central de ajuda com respostas para dúvidas repetidas, como segunda via de boleto, redefinição de senha e status de entrega. (sugerida pela IA · viável)
- Registrar cada pedido de e-mail ou WhatsApp em uma planilha compartilhada e definir uma escala diária de triagem entre os três atendentes. (sugerida pela IA · viável)
- Contratar um help desk pronto para centralizar o e-mail suporte@ e distribuir os pedidos automaticamente. (sugerida pela IA · viável)
- Contratar um quarto atendente dedicado à triagem e à distribuição dos pedidos. (sua · inviável): viola A solução tem que funcionar com os três atendentes atuais, sem contratação neste trimestre

## Suposições e esclarecimentos

*Nenhuma.*

## Comparação das Opções

### Criar uma central de ajuda com respostas para dúvidas repetidas, como segunda via de boleto, redefinição de senha e status de entrega. (viável)

| Dimensão | Texto |
| --- | --- |
| Ganhos | Pode reduzir em até 20% as dúvidas repetidas; cresce sem custo por atendimento. |
| Perdas | Não atribui responsável aos pedidos restantes, cerca de 80% do volume. |
| Esforço | Escrever artigos e revisar respostas semanalmente. |
| Escala | Absorve dúvidas repetidas sem aumentar o custo por atendimento, mas não organiza a demanda restante. |
| Manutenção | Exige atualização semanal da central de ajuda. |
| Reversibilidade | Fácil de interromper; os canais e conversas não precisam mudar. |

### Registrar cada pedido de e-mail ou WhatsApp em uma planilha compartilhada e definir uma escala diária de triagem entre os três atendentes. (viável)

| Dimensão | Texto |
| --- | --- |
| Ganhos | Dá visibilidade e responsáveis para os pedidos já na semana que vem, sem custo adicional. |
| Perdas | O registro manual consome tempo e pode deixar pedidos sem atualização nos picos. |
| Esforço | Cerca de uma hora diária por atendente para registrar pedidos, além de atualizar situações e cumprir a escala. |
| Escala | Com o volume crescendo, o registro manual vira gargalo e a planilha pode ficar desatualizada. |
| Manutenção | Depende de disciplina diária dos três atendentes para registrar e atualizar cada pedido. |
| Reversibilidade | Muito fácil: basta parar de preencher; não altera as caixas nem perde histórico. |

### Contratar um help desk pronto para centralizar o e-mail suporte@ e distribuir os pedidos automaticamente. (viável)

| Dimensão | Texto |
| --- | --- |
| Ganhos | Centraliza e distribui automaticamente os pedidos de e-mail, cerca de 70% do volume, com relatório de primeira resposta; importa o histórico do Gmail. |
| Perdas | Até a aprovação da API em março, o WhatsApp fica fora da fila única e exige acompanhamento separado. |
| Esforço | Configuração inicial do help desk; depois, um atendente por dia registra como ticket manual as conversas de WhatsApp que não forem resolvidas na hora. |
| Escala | A fila de e-mail escala com o plano por atendente; o WhatsApp continua dependendo de processo manual até a integração. |
| Manutenção | Pouco esforço recorrente no help desk após configurado; é preciso manter a cobertura diária e o registro manual do WhatsApp até março. |
| Reversibilidade | Fácil nas primeiras semanas: o Gmail mantém cópias e o plano é mensal; ao voltar, perdem-se atribuições e relatórios do help desk, mas as conversas ficam no Gmail. |

### Contratar um quarto atendente dedicado à triagem e à distribuição dos pedidos. (inviável)

**Viola:**\
*A solução tem que funcionar com os três atendentes atuais, sem contratação neste trimestre*

*Sem linha na matriz.*

*Recomendações da IA (sugestões, nenhuma virou Escolha sozinha)*

- “Contratar um help desk pronto para centralizar o e-mail suporte@ e distribuir os pedidos automaticamente.”: O3 é a melhor opção viável porque organiza automaticamente a maior parte dos pedidos, oferece relatório de primeira resposta e custa cerca de R$ 900 por mês, dentro do limite. A concessão é manter o WhatsApp em acompanhamento separado e registrar manualmente as conversas não resolvidas até a API ser aprovada em março; depois, a integração pode aproximá-lo da fila única. A recomendação é uma sugestão: a escolha é sua.

## Escolha e justificativa

Contratar um help desk pronto para centralizar o e-mail suporte@ e distribuir os pedidos automaticamente.

*Plano para três atendentes por cerca de R$ 900 por mês, com importação do histórico do Gmail. Resolve a fila e a atribuição de pedidos por e-mail; o WhatsApp entra na mesma ferramenta quando a API oficial for aprovada e, até lá, segue no aplicativo WhatsApp Business.*

| Dimensão | Texto |
| --- | --- |
| Ganhos | Centraliza e distribui automaticamente os pedidos de e-mail, cerca de 70% do volume, com relatório de primeira resposta; importa o histórico do Gmail. |
| Perdas | Até a aprovação da API em março, o WhatsApp fica fora da fila única e exige acompanhamento separado. |
| Esforço | Configuração inicial do help desk; depois, um atendente por dia registra como ticket manual as conversas de WhatsApp que não forem resolvidas na hora. |
| Escala | A fila de e-mail escala com o plano por atendente; o WhatsApp continua dependendo de processo manual até a integração. |
| Manutenção | Pouco esforço recorrente no help desk após configurado; é preciso manter a cobertura diária e o registro manual do WhatsApp até março. |
| Reversibilidade | Fácil nas primeiras semanas: o Gmail mantém cópias e o plano é mensal; ao voltar, perdem-se atribuições e relatórios do help desk, mas as conversas ficam no Gmail. |

## Opções descartadas

- Criar uma central de ajuda com respostas para dúvidas repetidas, como segunda via de boleto, redefinição de senha e status de entrega. (descartada pela Escolha): Reduz parte do volume, mas não dá dono aos cerca de 80% dos pedidos que sobram. Pode vir depois, como complemento.
- Registrar cada pedido de e-mail ou WhatsApp em uma planilha compartilhada e definir uma escala diária de triagem entre os três atendentes. (descartada pela Escolha): Custa uma hora por dia de cada atendente e vira gargalo justamente nos picos, com o volume crescendo 40%.
- Contratar um quarto atendente dedicado à triagem e à distribuição dos pedidos. (viola uma Restrição): A solução tem que funcionar com os três atendentes atuais, sem contratação neste trimestre

## Plano de execução

**Primeiro passo concreto:**\
Segunda, 4 de janeiro: abrir o teste gratuito do help desk, ligar o encaminhamento do suporte@ e importar os últimos 12 meses do Gmail. Na mesma semana, definir a escala diária de quem cuida do WhatsApp e registra como ticket o que não resolver na hora.

**Como reconhecer sucesso:**\
Até 29 de janeiro, nenhum pedido sem responsável no help desk e primeira resposta abaixo de 4 horas úteis em 80% dos pedidos de e-mail, medida pelo relatório da própria ferramenta durante duas semanas seguidas.

**Plano B:**\
Se em duas semanas a primeira resposta não cair, voltar o e-mail para o Gmail, que manteve cópia de tudo, e adotar a planilha compartilhada com escala de triagem até a API do WhatsApp sair em março.

## Histórico

| Estado | Data | Tipo | Assunto | Texto |
| --- | --- | --- | --- | --- |
| válido | 11/12/2026, 14:09 | Resposta | P 1.1: O que você considera ser o problema de fato no atendimento, além dos pedidos sem dono e das respostas demoradas? | Ninguém é dono do pedido quando ele chega. Cada atendente vê só a própria caixa, então não dá para saber o que está aberto, há quanto tempo e com quem. Pedido perdido e demora são sintomas dessa falta de fila única e de responsável. |
| válido | 11/12/2026, 14:09 | Resposta | P 1.2: Se esse problema continuar, qual consequência você espera para os clientes ou para a empresa? | Os dois clientes que reclamaram somam perto de 30% da receita recorrente. Se o atendimento continuar assim, o risco é perder pelo menos um deles na próxima renovação, e o time segue gastando tempo procurando pedido em vez de resolver. |
| válido | 11/12/2026, 14:09 | Resposta | P 1.3: O que torna necessário decidir como organizar o atendimento agora? | As renovações dos maiores contratos começam em março de 2027, e o volume de pedidos cresceu cerca de 40% no último semestre com o mesmo time de três atendentes. |
| válido | 11/12/2026, 14:10 | Síntese | Síntese do Bloco 1 | Você considera que o problema de fato é não haver um responsável definido nem uma visão compartilhada dos pedidos: cada atendente vê apenas a própria caixa, então não é possível saber o que está aberto, há quanto tempo ou com quem. Pedidos perdidos e respostas demoradas são sintomas. Se isso continuar, há risco de perder pelo menos um dos dois clientes que reclamaram — juntos, perto de 30% da receita recorrente — na próxima renovação, e o time continuará gastando tempo procurando pedidos em vez de resolvê-los. A decisão é necessária agora porque as renovações dos maiores contratos começam em março de 2027, enquanto o volume de pedidos cresceu cerca de 40% no último semestre sem aumento no time de três atendentes. |
| válido | 11/12/2026, 14:10 | Resposta | R 2.1: Existe uma data limite para a nova organização do atendimento estar pronta? Se sim, qual data e a que ela se aplica? | Sim. A nova organização precisa estar rodando nos dois canais, e-mail e WhatsApp, até 29 de janeiro de 2027, um mês antes de começarem as renovações de março. |
| superado | 11/12/2026, 14:10 | Resposta | R 2.2: Quais sistemas, ferramentas ou APIs o atendimento precisa envolver ou integrar, se houver? | O Gmail do Google Workspace (caixa suporte@), o WhatsApp e o HubSpot, de onde vem o cadastro dos clientes. No WhatsApp, a solução depende obrigatoriamente da API oficial do WhatsApp Business, e a aprovação da nossa conta pelo provedor só sai em março de 2027. |
| válido | 11/12/2026, 14:10 | Resposta | R 2.3: Que condições sobre prazo, sistemas ou outros aspectos da organização do atendimento são inegociáveis e eliminariam uma opção? | O custo total não pode passar de R$ 1.500 por mês. Não há contratação neste trimestre: tem que funcionar com os três atendentes atuais. E nenhum histórico de conversa com cliente pode ser perdido na mudança. |
| válido | 11/12/2026, 14:10 | Resposta | R 2.4: Que características seriam desejáveis na organização do atendimento, mas poderiam ser negociadas se necessário? | Manter o número de WhatsApp que os clientes já conhecem, ter relatório de tempo de primeira resposta e uma ferramenta com interface em português. |
| válido | 11/12/2026, 14:10 | Restrição | Restrição | O custo total da solução não pode passar de R$ 1.500 por mês |
| válido | 11/12/2026, 14:10 | Restrição | Restrição | A solução tem que funcionar com os três atendentes atuais, sem contratação neste trimestre |
| válido | 11/12/2026, 14:10 | Restrição | Restrição | Nenhum histórico de conversa com cliente pode ser perdido na mudança |
| válido | 11/12/2026, 14:10 | Preferência | Preferência | Manter o número de WhatsApp que os clientes já conhecem |
| válido | 11/12/2026, 14:10 | Preferência | Preferência | Ter relatório de tempo de primeira resposta |
| válido | 11/12/2026, 14:10 | Preferência | Preferência | Ferramenta com interface em português |
| superado | 11/12/2026, 14:11 | Síntese | Síntese do Bloco 2 | A nova organização precisa estar funcionando no e-mail e no WhatsApp até 29 de janeiro de 2027, antes do início das renovações em março. O atendimento envolve o Gmail do Google Workspace na caixa suporte@, o WhatsApp e o HubSpot para cadastro de clientes. No WhatsApp, é obrigatória a API oficial do WhatsApp Business, mas a aprovação da conta pelo provedor só ocorrerá em março de 2027. As condições inegociáveis são custo de até R$ 1.500 por mês, operação com os três atendentes atuais e preservação de todo o histórico de conversas. São desejáveis manter o número de WhatsApp atual, ter relatório do tempo de primeira resposta e usar uma ferramenta em português. |
| válido | 11/12/2026, 14:12 | Resposta | R 2.2: Quais sistemas, ferramentas ou APIs o atendimento precisa envolver ou integrar, se houver? | O Gmail do Google Workspace (caixa suporte@), o WhatsApp e o HubSpot, de onde vem o cadastro dos clientes. A API oficial do WhatsApp Business só é aprovada em março de 2027, mas ela não é obrigatória para o prazo de janeiro: até lá o WhatsApp pode operar pelo aplicativo WhatsApp Business, no número atual, com os aparelhos dos três atendentes vinculados. |
| válido | 11/12/2026, 14:13 | Síntese | Síntese do Bloco 2 | A nova organização precisa estar funcionando no e-mail e no WhatsApp até 29 de janeiro de 2027, antes do início das renovações em março. O atendimento envolve o Gmail do Google Workspace na caixa suporte@, o WhatsApp e o HubSpot para cadastro de clientes. A API oficial do WhatsApp Business só será aprovada em março de 2027 e não é obrigatória para o prazo de janeiro: até lá o WhatsApp opera pelo aplicativo WhatsApp Business, no número atual, com os aparelhos dos três atendentes vinculados. As condições inegociáveis são custo de até R$ 1.500 por mês, operação com os três atendentes atuais e preservação de todo o histórico de conversas. São desejáveis manter o número de WhatsApp atual, ter relatório do tempo de primeira resposta e usar uma ferramenta em português. |
| válido | 11/12/2026, 14:13 | Resposta | O 3.1: Que condições, se houver, fariam os pedidos deixarem de chegar pelos canais ou situações que hoje tornam difícil assumir a responsabilidade por eles? | Parte dos pedidos são dúvidas repetidas (segunda via de boleto, redefinição de senha, status de entrega). Uma central de ajuda com respostas prontas tiraria talvez 20% do volume, mas não elimina o problema: os pedidos que sobram continuam precisando de dono. |
| válido | 11/12/2026, 14:13 | Resposta | O 3.2: Qual é a forma mais simples que você considera viável para acompanhar todos os pedidos e saber quem está responsável por cada um, mesmo que parte do processo seja manual? | Uma planilha compartilhada em que todo pedido que chega, por e-mail ou WhatsApp, vira uma linha com cliente, data, responsável e situação, mais uma escala diária de quem faz a triagem. É manual, mas dá para começar na semana que vem. |
| válido | 11/12/2026, 14:13 | Resposta | O 3.3: Entre as mudanças que você considera possíveis, qual parece entregar a maior parte da melhora no acompanhamento dos pedidos com o menor esforço? | Contratar um help desk pronto, com caixa compartilhada para o e-mail suporte@ e distribuição automática. Resolve fila e responsável no e-mail, que é a maior parte do volume, em poucos dias; o WhatsApp entra na mesma ferramenta quando a API for aprovada. |
| válido | 11/12/2026, 14:13 | Resposta | O 3.4: Se você adotar essa forma mais simples de acompanhamento, quão fácil seria desfazê-la ou voltar ao processo atual caso não funcione? | Muito fácil: a planilha não mexe nas caixas de e-mail nem no WhatsApp. Se não funcionar, é só parar de preencher, e nenhum histórico se perde. |
| válido | 11/12/2026, 14:13 | Síntese | Síntese do Bloco 3 | As dúvidas repetidas, como segunda via de boleto, redefinição de senha e status de entrega, poderiam representar cerca de 20% menos pedidos com uma central de ajuda, mas os pedidos restantes ainda precisariam de um responsável. Como forma simples de acompanhar todos os pedidos, foi proposta uma planilha compartilhada preenchida manualmente, com cliente, data, responsável e situação, junto de uma escala diária de triagem, que poderia começar na semana que vem. Para obter a maior parte da melhora com pouco esforço, foi apontado um help desk pronto com caixa compartilhada e distribuição automática para o e-mail; o WhatsApp entraria na mesma ferramenta quando a API fosse aprovada. A planilha seria fácil de abandonar sem alterar as caixas ou perder histórico. |
| válido | 11/12/2026, 14:14 | Opção | Opção | Criar uma central de ajuda com respostas para dúvidas repetidas, como segunda via de boleto, redefinição de senha e status de entrega. |
| válido | 11/12/2026, 14:14 | Opção | Opção | Registrar cada pedido de e-mail ou WhatsApp em uma planilha compartilhada e definir uma escala diária de triagem entre os três atendentes. |
| válido | 11/12/2026, 14:14 | Opção | Opção | Contratar um help desk pronto para centralizar o e-mail suporte@ e distribuir os pedidos automaticamente. |
| válido | 11/12/2026, 14:14 | Opção | Opção | Contratar um quarto atendente dedicado à triagem e à distribuição dos pedidos. |
| válido | 11/12/2026, 14:15 | Resposta | O 4.1: Se o help desk não funcionar como esperado, quão fácil seria voltar ao processo atual, considerando a importação do histórico do Gmail e o atendimento pelo aplicativo WhatsApp Business até a API ser aprovada? | Fácil nas primeiras semanas: o Gmail continua recebendo cópia de tudo, então basta desligar o encaminhamento para o help desk e voltar às caixas. O plano é mensal, sem fidelidade. O que se perde ao voltar são as atribuições e os relatórios criados lá dentro; as conversas ficam no Gmail. |
| válido | 11/12/2026, 14:15 | Resposta | O 4.2: Se a contratação de um quarto atendente fosse considerada, quão fácil seria desfazê-la caso não funcionasse? | Difícil e caro: desfazer uma contratação envolve rescisão e semanas de treinamento perdidas. É a menos reversível das opções, além de violar a Restrição. |
| válido | 11/12/2026, 14:15 | Síntese | Síntese do Bloco 4 | O help desk parece fácil de abandonar nas primeiras semanas: o Gmail continuaria recebendo cópias, o plano seria mensal e as conversas permaneceriam no Gmail. Ao voltar, seriam perdidas as atribuições e os relatórios criados no help desk. Já desfazer a contratação de um quarto atendente seria difícil e caro, além de contrariar a restrição de não contratar neste trimestre. |
| válido | 11/12/2026, 14:16 | Resposta | B 5.1: Na central de ajuda, o que você espera ganhar e perder com a redução de até 20% dos pedidos repetidos? | Ganha: menos pedidos repetidos, e a central cresce sem custo por atendimento. Perde: alguém precisa escrever e atualizar os artigos toda semana, e ela não resolve o dono dos 80% que sobram. |
| válido | 11/12/2026, 14:16 | Resposta | B 5.2: Na planilha e na escala diária, o que você espera ganhar e perder em acompanhamento e tempo de triagem à medida que o volume crescer? | Ganha visibilidade já na semana que vem, sem custo. Mas com 40% a mais de volume, registrar cada pedido à mão vira gargalo: a planilha fica desatualizada justo nos dias de pico, que é quando os pedidos se perdem. |
| válido | 11/12/2026, 14:16 | Resposta | B 5.3: Quanto esforço você prevê para manter a planilha completa e a escala de triagem funcionando no dia a dia? | Cerca de uma hora por dia de cada atendente só copiando pedido para a planilha, mais a disciplina de atualizar a situação. Na prática, depende de ninguém esquecer. |
| válido | 11/12/2026, 14:16 | Resposta | B 5.4: No help desk, que ganhos e perdas você prevê com a fila e a distribuição automáticas no e-mail, enquanto o WhatsApp continua no aplicativo até a API ser aprovada? | Ganha fila única, dono por pedido e relatório de primeira resposta no e-mail, que é uns 70% do volume. Perde: até março o WhatsApp fica fora da fila, com acompanhamento separado. Escala bem: o plano cresce por atendente. |
| válido | 11/12/2026, 14:16 | Resposta | B 5.5: Que esforço recorrente você prevê para manter o help desk e os pedidos de WhatsApp acompanhados até a integração pela API? | Pouco no help desk depois de configurado. Até a API, um atendente por dia fica responsável pelo WhatsApp e registra no help desk, como ticket manual, cada conversa que não resolver na hora. |
| válido | 11/12/2026, 14:16 | Resposta | B 5.6: Para o quarto atendente, que ganhos e perdas você prevê ao dedicar uma pessoa à triagem, considerando que a opção não atende à restrição de manter o time atual? | Ganharia uma pessoa só para triagem, mas custa um salário inteiro, leva semanas para treinar e viola a Restrição de não contratar. Fica registrada só como referência. |
| válido | 11/12/2026, 14:16 | Síntese | Síntese do Bloco 5 | A central de ajuda pode reduzir até 20% dos pedidos repetidos e crescer sem custo por atendimento, mas exige escrever e atualizar artigos toda semana e não atribui responsáveis aos demais pedidos. A planilha dá visibilidade rapidamente e não tem custo, porém o registro manual pode virar gargalo com o aumento de volume; mantê-la completa exigiria cerca de uma hora diária por atendente, além de disciplina para atualizar as situações. O help desk organiza o e-mail, que representa cerca de 70% do volume, com fila única, responsáveis e relatório de primeira resposta, e escala conforme o número de atendentes. Até março de 2027, o WhatsApp segue fora da fila e precisa de acompanhamento separado: um atendente por dia registraria manualmente como ticket as conversas não resolvidas na hora. Depois de configurado, o esforço recorrente do help desk é baixo. A contratação de um quarto atendente daria uma pessoa dedicada à triagem, mas custaria um salário inteiro, exigiria semanas de treinamento e violaria a restrição de manter a equipe atual; fica apenas como referência. |
| válido | 11/12/2026, 14:17 | Matriz | Criar uma central de ajuda com respostas para dúvidas repetidas, como segunda via de boleto, redefinição de senha e status de entrega. | Ganhos: Pode reduzir em até 20% as dúvidas repetidas; cresce sem custo por atendimento. · Perdas: Não atribui responsável aos pedidos restantes, cerca de 80% do volume. · Esforço: Escrever artigos e revisar respostas semanalmente. · Escala: Absorve dúvidas repetidas sem aumentar o custo por atendimento, mas não organiza a demanda restante. · Manutenção: Exige atualização semanal da central de ajuda. · Reversibilidade: Fácil de interromper; os canais e conversas não precisam mudar. |
| válido | 11/12/2026, 14:17 | Matriz | Registrar cada pedido de e-mail ou WhatsApp em uma planilha compartilhada e definir uma escala diária de triagem entre os três atendentes. | Ganhos: Dá visibilidade e responsáveis para os pedidos já na semana que vem, sem custo adicional. · Perdas: O registro manual consome tempo e pode deixar pedidos sem atualização nos picos. · Esforço: Cerca de uma hora diária por atendente para registrar pedidos, além de atualizar situações e cumprir a escala. · Escala: Com o volume crescendo, o registro manual vira gargalo e a planilha pode ficar desatualizada. · Manutenção: Depende de disciplina diária dos três atendentes para registrar e atualizar cada pedido. · Reversibilidade: Muito fácil: basta parar de preencher; não altera as caixas nem perde histórico. |
| válido | 11/12/2026, 14:17 | Matriz | Contratar um help desk pronto para centralizar o e-mail suporte@ e distribuir os pedidos automaticamente. | Ganhos: Centraliza e distribui automaticamente os pedidos de e-mail, cerca de 70% do volume, com relatório de primeira resposta; importa o histórico do Gmail. · Perdas: Até a aprovação da API em março, o WhatsApp fica fora da fila única e exige acompanhamento separado. · Esforço: Configuração inicial do help desk; depois, um atendente por dia registra como ticket manual as conversas de WhatsApp que não forem resolvidas na hora. · Escala: A fila de e-mail escala com o plano por atendente; o WhatsApp continua dependendo de processo manual até a integração. · Manutenção: Pouco esforço recorrente no help desk após configurado; é preciso manter a cobertura diária e o registro manual do WhatsApp até março. · Reversibilidade: Fácil nas primeiras semanas: o Gmail mantém cópias e o plano é mensal; ao voltar, perdem-se atribuições e relatórios do help desk, mas as conversas ficam no Gmail. |
| válido | 11/12/2026, 14:17 | Escolha | Escolha | Contratar um help desk pronto para centralizar o e-mail suporte@ e distribuir os pedidos automaticamente. |
| válido | 11/12/2026, 14:17 | Plano | Primeiro passo concreto | Segunda, 4 de janeiro: abrir o teste gratuito do help desk, ligar o encaminhamento do suporte@ e importar os últimos 12 meses do Gmail. Na mesma semana, definir a escala diária de quem cuida do WhatsApp e registra como ticket o que não resolver na hora. |
| válido | 11/12/2026, 14:17 | Plano | Como reconhecer sucesso | Até 29 de janeiro, nenhum pedido sem responsável no help desk e primeira resposta abaixo de 4 horas úteis em 80% dos pedidos de e-mail, medida pelo relatório da própria ferramenta durante duas semanas seguidas. |
| válido | 11/12/2026, 14:18 | Plano | Plano B | Se em duas semanas a primeira resposta não cair, voltar o e-mail para o Gmail, que manteve cópia de tudo, e adotar a planilha compartilhada com escala de triagem até a API do WhatsApp sair em março. |
