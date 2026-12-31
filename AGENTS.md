# AGENTS — Savings IR

Ferramenta isolada do Allan Workbench. Siga as regras globais em `0. login portal/docs/AGENTS.md`.

## Escopo

- Simulador de PGBL e eficiência tributária (CLT + PJ Simples Nacional).
- Todo o cálculo é client-side e efêmero: não há tabela de dados, persistência ou upload.
- A UI herdada é single-file (`index.html`) com Tailwind CDN e Lucide. Exceção registrada com
  `shortcut:`; não adicione novas dependências de UI.

## Contratos que não devem ser quebrados

- `<body style="display: none">` só é revelado pelo `workbench-bridge.js` após validar a sessão.
- `config.js` contém apenas chaves públicas (`anon`/publishable). Nunca inserir `service_role`.
- O script do bridge é injetado a partir de `CONFIG.PORTAL_URL`; não copiar o arquivo para cá.
- `sql/setup.sql` só faz `INSERT` em `applications` e `user_applications`. Nunca recriar policies
  dessas tabelas (risco de recursão `42P17` e queda do portal).

## Ao alterar

- Preserve os IDs usados pelo JS inline (`kpi*`, `in*`, `tabelaMensalBody`, etc.).
- O cálculo fica em `calculo.js`, sem acesso a tela, rede ou banco. Mude-o com teste em `tests/` e
  rode `node --test`.
- Rode a página por HTTP local e confira os KPIs, a tabela mensal e o reset.
- Registre a mudança em `docs/CHANGELOG.md`.

## Agent skills

### Issue tracker

Issues e specs ficam no GitHub Issues de `allanuchoa/savings-ir` (repositório público), via `gh`. See `docs/agents/issue-tracker.md`.

### Triage labels

Os cinco labels padrão: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` e `docs/adr/` na raiz do repositório. See `docs/agents/domain.md`.
