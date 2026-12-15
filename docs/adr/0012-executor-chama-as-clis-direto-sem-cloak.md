# O executor chama as CLIs direto, com a conta autenticada no host

O desenho original punha o Cloak entre o executor e as CLIs, para escolher a conta de cada chamada por perfil. No uso real, a escolha de perfil nunca foi usada, e o Cloak virou um requisito a mais: instalar, registrar cada CLI e autenticar nele uma que já estava autenticada no host. O executor passa a chamar `claude`, `codex`, `grok` e `agy` direto, com a conta que cada uma já usa.

O executor assume o que o Cloak garantia e ainda importa: as chaves de API que estiverem no ambiente não chegam à CLI, para uma chave esquecida nunca virar cobrança por uso da API. Cada provedor declara as suas (`apiKeyVariables`).

## Considered Options

- Manter o Cloak: permite escolher na tela uma conta diferente da usada no terminal, mas exige de todos a instalação e, às vezes, um segundo login. Quem precisa de outra conta já tem a variável de diretório da própria CLI.

## Consequences

Para usar outra conta, o executor é iniciado com `CLAUDE_CONFIG_DIR`, `CODEX_HOME` ou `GROK_HOME` no ambiente; a troca vale para todas as chamadas até reiniciá-lo e não aparece na página de Configuração.

A migration `0020_direct_clis` apaga o perfil registrado em cada Tentativa e converte as falhas do Cloak em falhas da CLI. Desfazê-la recria as colunas vazias, sem recuperar o que havia nelas.
