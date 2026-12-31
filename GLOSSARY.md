# Savings IR

Simulação do imposto de renda anual de uma pessoa física brasileira, para encontrar formas legais de pagar menos. Os termos abaixo valem para a interface, a documentação e as issues.

## Language

### Declaração

**Usuário**:
Quem acessa a ferramenta com login e é dono dos planos que cria. Pode simular titulares que não são usuários.

**Titular**:
A pessoa física que entrega a declaração e cujo imposto é simulado.
_Avoid_: Usuário, cliente, contribuinte

**Dependente**:
Pessoa incluída na declaração do titular, com rendas e despesas próprias somadas às dele.

**Ano-calendário**:
O ano em que as rendas foram recebidas e as despesas foram pagas. A declaração é entregue no ano seguinte.
_Avoid_: Exercício, ano-base

**Declaração completa**:
Modelo em que a base de cálculo é reduzida pelas deduções comprovadas.
_Avoid_: Deduções legais

**Declaração simplificada**:
Modelo em que todas as deduções são trocadas por um desconto padrão de 20% da renda tributável, com limite anual.

### Redução do imposto

**Dedução**:
Valor que reduz a base de cálculo na declaração completa, como saúde, educação, dependentes, INSS e PGBL.
_Avoid_: Abatimento, desconto

**Destinação**:
Doação incentivada abatida diretamente do imposto devido, até um limite percentual dele. Redireciona o imposto e não gera ganho para o titular.
_Avoid_: Dedução de doação, doação dedutível

**Economia**:
Diferença entre o imposto devido em dois cenários, cada um calculado no modelo de declaração mais vantajoso.
_Avoid_: Restituição, ganho

**Imposto retido**:
Imposto de renda que as fontes pagadoras já descontaram durante o ano, sem o 13º. Estimado pela ferramenta ou informado pelo titular.

**Restituição**:
Imposto retido menos o imposto do ano, quando sobra. Quando falta, é imposto a pagar.
_Avoid_: Economia, reembolso

**Teto do PGBL**:
Limite de 12% da renda tributável anual para deduzir contribuições à previdência complementar.
_Avoid_: Limite 12, teto dos 12%

### Renda da empresa

**Pró-labore**:
Remuneração do sócio pelo trabalho na empresa. É renda tributável e compõe o teto do PGBL.
_Avoid_: Salário do sócio, retirada

**Lucro distribuído**:
Parcela do resultado da empresa paga ao sócio. Não compõe o teto do PGBL.
_Avoid_: Lucro isento, dividendo, retirada

### Simulação

**Cálculo rápido**:
Simulação avulsa, sem titular identificado e sem gravação.
_Avoid_: Simulador, modo simples

**Plano**:
Simulação gravada de um titular em um ano-calendário. Existe no máximo um por titular e ano.
_Avoid_: Cenário, projeto

**Plano aberto**:
Plano que ainda aceita alterações.

**Plano fechado**:
Plano somente leitura, com os valores, o resultado e as regras fiscais do momento do fechamento. Pode ser reaberto para retificação.
_Avoid_: Ano encerrado, arquivado
