# Changelog — Savings IR

## [1.6.0] - 2026-12-31
### Modificado
- A ferramenta abre em **Planos**; o cálculo rápido é a segunda aba. Convidados continuam só com o cálculo rápido. - (Autor: Agente de IA Claude Opus 5.6)
- O cronograma mensal também aparece no modo Declarar, sem as colunas de aporte.
- O título **Savings IR** volta à página inicial.

### Removido
- Ícone com a inicial do titular.

## [1.5.0] - 2026-12-31
### Adicionado
- **Imposto retido** calculado pelo salário e pelo pró-labore, mês a mês, nos dois modos. Pode ser trocado pelo valor dos informes. Planos sem esse campo preenchido passam a usar o calculado; planos fechados não mudam. - (Autor: Agente de IA Claude Opus 5.6)
- **Da renda à restituição**: a conta inteira até o valor a restituir ou a pagar, com e sem o aporte em PGBL.
- Quanto cada dedução reduz da base e do imposto.
- Modo `?dev` para abrir a página em localhost sem login, só com o cálculo rápido.

### Modificado
- O primeiro cartão mostra a restituição, com o mesmo tamanho dos outros. A economia continua no demonstrativo.
- Verde no lugar do rosa; coral quando há imposto a pagar.
- Completa e simplificada deixam de parecer botões.

### Corrigido
- Abrir um assunto em **Seu ano** não fecha os outros, e a página não sai do lugar.
- **Salvar** mostra "Salvando…" na hora, não aceita cliques repetidos e termina em "Salvo". Fechar, reabrir, criar e excluir seguem o mesmo padrão.
- Os avisos dos planos flutuam no rodapé e não empurram mais a página.
- Aviso "Multiple GoTrueClient instances" no console.

## [1.4.0] - 2026-12-31
### Adicionado
- Gráficos das deduções e do PGBL por mês.
- A lista de planos mostra situação, resultado e próximo passo de cada ano.
- No celular, o resultado e o botão Salvar ficam fixos no rodapé.

### Modificado
- Visual novo em todas as telas e no PDF, com um assunto aberto por vez nas entradas. - (Autor: Agente de IA Claude Opus 5.6)
- **Destinação do imposto** fica sempre visível.
- As confirmações dos planos aparecem na própria página, não mais em janelas do navegador.
- CSS próprio em `estilo.css`; a página deixa de carregar Tailwind e Lucide.

### Corrigido
- Campos de valor só aceitam números e se formatam enquanto se digita (`10.000,00`). Campos de meses só aceitam de 0 a 12.

## [1.3.0] - 2026-12-31
### Adicionado
- **Planos**: salvar um cálculo rápido como plano de um titular e ano, com lista, edição e exclusão. Convidados continuam só com o cálculo rápido. - (Autor: Agente de IA Claude Opus 5.6)
- Planos do ano em andamento sugerem o aporte para os meses que faltam, e o ano seguinte pode copiar rendas e dependentes. Sem regras próprias do ano, o resultado é marcado como provisório.
- Modo **Declarar**: imposto já retido, valor a restituir ou a pagar e quanto ainda pode ser destinado, sem sugestão de aporte.
- Aviso quando a mesma pessoa aparece em dois planos do mesmo ano, como titular ou dependente.
- **Fechar e reabrir** um plano. O plano fechado guarda valores, resultado e regras daquele momento, e o banco recusa alterações.
- `sql/001_schema_sir.sql` com as tabelas `sir_titulares` e `sir_planos`, acessíveis só pelo dono.

### Corrigido
- Tabela mensal não sai mais cortada no PDF.

## [1.2.0] - 2026-12-31
### Adicionado
- Imposto calculado pela tabela completa de 2026, com a redução para rendas de até R$ 88.200, nos dois modelos de declaração. As regras ficam em `regras.js`, por ano-calendário.
- Aviso quando o PGBL não reduz o imposto.
- INSS do ano pode ser trocado pelo valor do informe de rendimentos.
- Custo líquido do pró-labore em cada empresa: IR e INSS menos a economia do espaço extra no PGBL.
- Bloco recolhido **Outras deduções e doações**, com despesas de saúde, educação e dependentes. A tela avisa quando um dependente aumenta o imposto.
- Destinação: quanto já foi doado, o limite de 6% do imposto e quanto ainda pode ser doado no ano ou na declaração.
- Alerta quando os lucros passam de R$ 50 mil por mês em uma empresa ou a renda do ano passa de R$ 600 mil.
- Testes automáticos do cálculo (`node --test`), que rodam antes do deploy. - (Autor: Agente de IA Claude Opus 5.6)

### Modificado
- Cálculo separado da tela, em `calculo.js`.
- A economia deixa de usar 27,5% fixos e passa a ser a diferença para a declaração simplificada.
- INSS com a tabela progressiva e o teto de 2026.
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
