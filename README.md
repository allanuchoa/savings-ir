# Savings IR

Ferramenta estática do **Allan Workbench** para simular **PGBL e eficiência tributária** de
pessoa física híbrida (CLT + CNPJs no Simples Nacional).

Origem: `calculadora_pgbl_e_efici_ncia_tribut_ria_irpf.html` (versão standalone). O cálculo roda
inteiro no navegador: nenhum valor é gravado ou enviado. A tela é responsiva (celular e desktop) e
o relatório sai em PDF pelo próprio navegador (**Exportar PDF** → salvar como PDF).

## Estrutura

```
index.html                    interface (single-file herdado)
regras.js                     regras fiscais por ano-calendário
calculo.js                    cálculo, sem acesso a tela, rede ou banco
tests/                        testes do cálculo
config.js                     chaves públicas do Supabase + URL do portal
supabase.js                   client Supabase (sessão compartilhada)
.github/workflows/deploy.yml  deploy do GitHub Pages a cada push na main
docs/PRD.md                   requisitos e fluxos
AGENTS.md                     regras locais para agentes de IA
CLAUDE.md                     importa o AGENTS.md no Claude Code
docs/agents/                  configuração das skills de engenharia
docs/CHANGELOG.md             histórico
sql/setup.sql                 registro no registry do portal (INSERT idempotente)
```

> A UI herdada usa Tailwind via CDN e Lucide. É uma exceção consciente à regra de CSS vanilla,
> marcada com `shortcut:` no `index.html`; migrar quando a interface estabilizar.

## Autenticação (SSO do Workbench)

- `config.js` aponta `PORTAL_URL` para `https://allanuchoa.github.io/portal/`.
- O `index.html` injeta `assets/js/workbench-bridge.js` do portal, que valida a sessão, injeta o
  header comum e redireciona para o portal quando não há sessão.
- O `<body>` começa oculto e só é revelado pelo bridge após a sessão ser confirmada.
- A sessão é compartilhada via `localStorage`, chave `sb-<project-id>-auth-token`, o que exige
  portal e ferramenta no mesmo origin (`allanuchoa.github.io`).

## Rodar localmente

```bash
python -m http.server 8000
# abra http://localhost:8000
```

Para validar apenas a interface e os cálculos, sem sessão, remova temporariamente o
`style="display: none"` do `<body>` e não carregue o bridge.

## Testes

```bash
node --test
```

Sem dependências: basta o Node 20 ou mais recente. O deploy só acontece se os testes passarem.

## Deploy

1. Repositório público `allanuchoa/savings-ir`.
2. GitHub → Settings → Pages → **Source: GitHub Actions**.
3. Push na `main` roda os testes e, se passarem, publica em `https://allanuchoa.github.io/savings-ir/`.

## Registro no portal

`sql/setup.sql` registra a ferramenta em `applications` e libera o acesso em
`user_applications`. Rodar no SQL Editor do Supabase (`service_role`); é idempotente.
O portal não precisa de alteração de código: ele lê o registry e gera o card dinamicamente.
