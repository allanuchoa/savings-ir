# Changelog — Savings IR

## [1.2.0] - 2026-12-31
### Adicionado
- Testes automáticos do cálculo (`node --test`), que rodam antes do deploy. - (Autor: Agente de IA Claude Opus 5.6)

### Modificado
- Cálculo separado da tela, em `calculo.js`, sem mudança nos resultados.
- Exemplo inicial trocado por um cenário genérico: CLT de R$ 10 mil por mês, sem previdência e sem CNPJ.

## [1.1.2] - 2026-12-31
### Adicionado
- `GLOSSARY.md` com os termos do domínio e ADR 0001, que registra a decisão de gravar planos no Supabase. Sem mudança na ferramenta. - (Autor: Agente de IA Claude Opus 5.6)

## [1.1.1] - 2026-12-31
### Adicionado
- Configuração das skills de engenharia para agentes: `AGENTS.md` e `CLAUDE.md` na raiz e `docs/agents/` (GitHub Issues como tracker, labels de triagem e documentação de domínio). Sem mudança na ferramenta. - (Autor: Agente de IA Claude Opus 5.6)

### Modificado
- Regras de `docs/AGENTS.md` movidas para o `AGENTS.md` da raiz, agora o único arquivo de regras para agentes; `docs/AGENTS.md` foi removido.

## [1.1.0] - 2026-11-04
### Adicionado
- Exportação em PDF via impressão do navegador, com layout de relatório claro (cabeçalho, premissas, KPIs, memória de cálculo e cronograma) e CSS `@media print`. - (Autor: Agente de IA DeepSeek V4.1 Flash Free)
- Ajustes de responsividade: KPIs em 2 colunas no celular, header compacto, formulários empilhados, inputs em 16px (sem zoom no iOS) e tabela com rolagem horizontal sinalizada.

### Modificado
- Banner da regra dos 12% virou um bloco recolhível (`<details>`), reduzindo o ruído visual.
- Ícones dos KPIs e das seções passaram a usar fundo neutro; a cor ficou reservada aos números e destaques.
- Ações do header encurtadas para “Restaurar”, “+ CNPJ” e “PDF” no celular.

## [1.0.0] - 2026-11-04
### Adicionado
- Ferramenta criada a partir da calculadora PGBL standalone, com SSO do Workbench (config.js, supabase.js e workbench-bridge.js). - (Autor: Agente de IA DeepSeek V4.1 Flash Free)
- Registro no registry do portal via `sql/setup.sql` (slug `savings-ir`) e deploy do GitHub Pages.
