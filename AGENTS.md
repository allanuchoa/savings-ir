# AGENTS — Savings IR

Ferramenta isolada do Allan Workbench. Siga as regras globais em `0. login portal/docs/AGENTS.md`.

## Escopo

- Simulador de PGBL e eficiência tributária (CLT + PJ Simples Nacional).
- O cálculo é client-side. O cálculo rápido não grava nada; os planos são gravados nas tabelas `sir_`
  (ADR 0001).
- A UI é HTML, CSS e JS sem framework: `index.html` e `estilo.css`. Não adicione dependências de UI.
- Visual: cor cheia separa os blocos, sem contornos coloridos nem degradês, sem rosa e com pouco
  texto. Verde é restituição, coral é imposto a pagar. Só parece botão o que é botão. As cores ficam
  em variáveis no início do `estilo.css`.

## Contratos que não devem ser quebrados

- `<body style="display: none">` só é revelado pelo `workbench-bridge.js` após validar a sessão. A única
  exceção é `?dev` em `localhost` ou `127.0.0.1`, sem login e sem planos.
- `config.js` contém apenas chaves públicas (`anon`/publishable). Nunca inserir `service_role`.
- O script do bridge é injetado a partir de `CONFIG.PORTAL_URL`; não copiar o arquivo para cá.
- `sql/setup.sql` só faz `INSERT` em `applications` e `user_applications`. Nunca recriar policies
  dessas tabelas (risco de recursão `42P17` e queda do portal).
- As tabelas da ferramenta ficam em `sql/001_schema_sir.sql`, reexecutável, com acesso só do dono e
  sem convidados. O mantenedor revisa e executa o SQL.
- Os planos guardam só apelidos, ano e valores totais. Texto digitado pelo usuário nunca vira HTML.

## Ao alterar

- Preserve os IDs usados pelo JS inline (`kpi*`, `in*`, `tabelaMensalBody`, etc.).
- Os planos ficam em `planos.js`.
- Leitura e formato dos números ficam em `formato.js`. Todo campo de valor leva `data-dinheiro` e todo
  campo de meses, `data-meses`: é o que barra letras e formata enquanto se digita.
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
