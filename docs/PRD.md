# PRD — Savings IR

## Problema

Pessoa física híbrida (CLT + CNPJs no Simples Nacional) precisa decidir quanto aportar em PGBL
para maximizar a restituição do IRPF, respeitando o teto de 12% da renda bruta tributável.

## Usuário

- Profissional com salário CLT e um ou mais CNPJs no Simples Nacional.
- Quer comparar o cenário atual com o aporte necessário e ver o efeito no caixa mensal.

## Fluxos

1. Informar renda CLT, meses, PGBL já aportado e meses restantes no ano.
2. Adicionar CNPJs (pró-labore e lucros isentos) para ampliar o teto de 12%.
3. Ver KPIs: renda tributável, teto de 12%, aporte adicional, economia/restituição.
4. Conferir a tabela mensal com a distribuição do aporte e o total anual.
5. Restaurar o exemplo inicial.

## Requisitos funcionais

- Cálculo 100% local, sem persistência e sem chamadas de escrita.
- Máscara e formatação BRL; recálculo ao editar qualquer campo.
- Estado inicial com um exemplo genérico: CLT de R$ 10 mil por mês, sem previdência e sem CNPJ.
- Acesso somente com sessão ativa do Workbench (redirect ao portal caso contrário).

## Fora de escopo

- Histórico de simulações, multiusuário, exportação e integrações fiscais.
- Substituir apuração oficial da Receita Federal.
