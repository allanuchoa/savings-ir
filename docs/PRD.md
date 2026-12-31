# PRD — Savings IR

## Problema

A pessoa física quer pagar menos IR dentro da lei, mas não sabe quais deduções compensam, qual modelo
de declaração entregar nem quanto ainda pode fazer antes do fim do ano.

## Usuário

- Quem tem renda CLT, pró-labore ou os dois, com ou sem dependentes.
- Quem cuida da declaração de mais de uma pessoa da família.

## Fluxos

1. **Cálculo rápido**: informar rendas e PGBL e ver a economia, o melhor modelo de declaração e o
   aporte sugerido. Saúde, educação, dependentes e doações ficam em um bloco recolhido. Nada é gravado.
2. **Planos**: salvar o cálculo como plano de um titular e ano. No modo Planejar, ver o aporte para os
   meses que faltam e começar o ano seguinte. No modo Declarar, ver o imposto a restituir ou a pagar e
   fechar o plano depois de entregar a declaração.
3. Exportar o resultado em PDF.

## Requisitos funcionais

- Cálculo no navegador, com as regras fiscais separadas por ano-calendário.
- No máximo um plano por titular e ano, visível só para quem o criou.
- São gravados só apelidos, ano e valores totais.
- Convidados do portal usam só o cálculo rápido.
- Estado inicial com um exemplo genérico: CLT de R$ 10 mil por mês, sem previdência e sem CNPJ.
- Acesso somente com sessão ativa do Workbench (redirect ao portal caso contrário).

## Fora de escopo

- Pensão alimentícia, livro-caixa, declaração conjunta e tributação de lucros distribuídos.
- Compartilhamento de planos e integrações fiscais.
- Substituir apuração oficial da Receita Federal.
