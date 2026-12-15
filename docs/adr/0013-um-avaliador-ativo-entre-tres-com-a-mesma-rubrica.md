# Um avaliador ativo entre três, com a mesma rubrica e o mesmo limite

O Jev deixa de ser o único avaliador: o Clef (Cloudflare Workers AI) e o Decisions (OpenAI) respondem à mesma primitiva, uma escolha entre opções com probabilidades e confiança. O usuário escolhe na Configuração qual está ativo, e ele faz todas as próximas Avaliações. Cada Avaliação grava o avaliador, o modelo pedido e o que respondeu; as já feitas ficam com o seu. Numa falha, nada troca sozinho: o usuário ativa outro e tenta de novo, ou decide sem Avaliação.

Os três recebem as mesmas rubricas, em português (ADR 0001), e seguem o limite de 0,7 (ADR 0003). Nos testes da One Model Arena, as escolhas com confiança de pelo menos 0,7 acertaram 333 de 337 no Clef e 296 de 301 no Decisions (só nas perguntas de texto, 109 de 109 em cada um). É indício, não calibração: eram perguntas de outro tipo, e a maioria tinha imagens, que o PROBE não envia.

As credenciais e os modelos vêm do ambiente do backend. O banco guarda só qual avaliador está ativo, e a tela só mostra se a credencial existe.

## Considered Options

- Os três avaliando ao mesmo tempo, com comparação ou voto: triplica o custo de cada Avaliação e cria uma regra de desempate que o método não pede.
- Troca automática quando o ativo falha: esconderia do usuário quem julgou, e uma Avaliação seria feita sem que ele pedisse àquele avaliador.
- Chaves digitadas na Configuração e guardadas no banco: exigiria cifrá-las e proteger a chave de cifra. Fica para quando o `.env.local` não bastar.

## Consequences

Trocar o avaliador no meio de um Processo mistura avaliadores no histórico dele; cada Avaliação diz qual a fez. O Clef aceita 64 perguntas por chamada: uma Avaliação com mais pares se divide em chamadas, e a falha de uma delas é a falha da Avaliação inteira. Os relatórios congelados antes desta decisão não citam o avaliador, e são lidos como do Jev. Nos ADRs anteriores, "o Jev" vale para o avaliador ativo, menos no experimento do ADR 0001, que foi feito só com ele.
