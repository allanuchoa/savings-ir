# Savings IR

Ferramenta estática do **Allan Workbench** para mostrar como **pagar menos imposto de renda**:
PGBL, saúde, educação, dependentes, doações e pró-labore.

Origem: `calculadora_pgbl_e_efici_ncia_tribut_ria_irpf.html` (versão standalone). O cálculo
roda no navegador. O cálculo rápido não grava nada; os planos são gravados no Supabase e só quem os
criou os acessa. A tela é responsiva (celular e desktop) e
o relatório sai em PDF pelo próprio navegador (**Exportar PDF** → salvar como PDF).

## Estrutura

```
index.html                    interface
estilo.css                    visual da tela e do PDF
formato.js                    leitura e formato dos números digitados
regras.js                     regras fiscais por ano-calendário
calculo.js                    cálculo, sem acesso a tela, rede ou banco
tests/                        testes do cálculo, dos planos e dos números
config.js                     chaves públicas do Supabase + URL do portal
planos.js                     planos gravados: lista, edição e exclusão
supabase.js                   client Supabase (sessão compartilhada)
.github/workflows/deploy.yml  deploy do GitHub Pages a cada push na main
docs/PRD.md                   requisitos e fluxos
AGENTS.md                     regras locais para agentes de IA
CLAUDE.md                     importa o AGENTS.md no Claude Code
docs/agents/                  configuração das skills de engenharia
docs/CHANGELOG.md             histórico
sql/setup.sql                 registro no registry do portal (INSERT idempotente)
sql/001_schema_sir.sql        tabelas dos planos
```

> A interface não usa framework. Os ícones são traços do Lucide copiados para o `index.html`.

## Autenticação (SSO do Workbench)

- `config.js` aponta `PORTAL_URL` para `https://allanuchoa.github.io/portal/`.
- O `index.html` injeta `assets/js/workbench-bridge.js` do portal, que valida a sessão, injeta o
  header comum e redireciona para o portal quando não há sessão.
- O `<body>` começa oculto e só é revelado pelo bridge após a sessão ser confirmada.
- A sessão é compartilhada via `localStorage`, chave `sb-<project-id>-auth-token`, o que exige
  portal e ferramenta no mesmo origin (`allanuchoa.github.io`).

## Rodar localmente

```bash
python -m http.server 5500
# abra http://localhost:5500/?dev
```

O `?dev` só funciona em `localhost` e `127.0.0.1`. Ele pula o login do portal e mostra o cálculo rápido;
os planos precisam de login, que só existe no site publicado.

## Testes

```bash
node --test
```

Sem dependências: basta o Node 20 ou mais recente. O deploy só acontece se os testes passarem.

## Deploy

1. Repositório público `allanuchoa/savings-ir`.
2. GitHub → Settings → Pages → **Source: GitHub Actions**.
3. Push na `main` roda os testes e, se passarem, publica em `https://allanuchoa.github.io/savings-ir/`.

## Banco dos planos

Rodar `sql/001_schema_sir.sql` no SQL Editor do Supabase **antes** de publicar uma versão que use os
planos. Pode ser reexecutado sem perder dados.

## Registro no portal

`sql/setup.sql` registra a ferramenta em `applications` e libera o acesso em
`user_applications`. Rodar no SQL Editor do Supabase (`service_role`); é idempotente.
O portal não precisa de alteração de código: ele lê o registry e gera o card dinamicamente.
