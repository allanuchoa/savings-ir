# Persistir planos no Supabase

O Savings IR nasceu sem gravar nada: todo cálculo era local e efêmero. Para planejar o imposto de várias pessoas da família e fechar um ano enquanto se planeja o seguinte, os planos passam a ser gravados no Supabase do Workbench, em tabelas próprias com prefixo `sir_` e acesso restrito ao dono. O cálculo rápido continua sem gravar nada.

## Considered Options

- **Continuar sem gravar**: não permite acompanhar pessoas nem anos.
- **Gravar só no navegador**: evita guardar dados sensíveis no servidor, mas os planos se perdem ao limpar o navegador e não aparecem em outro dispositivo.

## Consequences

- A ferramenta passa a guardar renda e gastos de saúde de terceiros. Por isso, grava só apelido, ano e valores totais: nada de CPF, recibos, nomes de profissionais ou descrição de tratamentos.
- O usuário pode excluir um titular e todos os planos dele.
- Convidados do portal não gravam planos, porque a sessão deles expira.
