// Regras fiscais por ano-calendário. Para incluir um ano, acrescente uma entrada.
// Fontes de 2026: tabelas da Receita Federal (gov.br/receitafederal, "Tributação de 2026"),
// tabela de contribuição mensal do INSS (Portaria MPS/MF nº 13/2026) e Lei nº 15.270/2025.
(function (raiz) {
    'use strict';

    const REGRAS = {
        2026: {
            // [base anual até, alíquota, parcela a deduzir]; null = sem limite
            faixas: [
                [29145.60, 0, 0],
                [33919.80, 0.075, 2185.92],
                [45012.60, 0.15, 4729.91],
                [55976.16, 0.225, 8105.85],
                [null, 0.275, 10904.66]
            ],
            reducao: { rendaIsenta: 60000, maxima: 2694.15, rendaLimite: 88200, constante: 8429.73, fator: 0.095575 },
            simplificada: { percentual: 0.20, limite: 17640 },
            // Retenção na fonte, mês a mês. O desconto simplificado vale quando supera INSS e previdência.
            mensal: {
                faixas: [
                    [2428.80, 0, 0],
                    [2826.65, 0.075, 182.16],
                    [3751.05, 0.15, 394.16],
                    [4664.68, 0.225, 675.49],
                    [null, 0.275, 908.73]
                ],
                reducao: { rendaIsenta: 5000, maxima: 312.89, rendaLimite: 7350, constante: 978.62, fator: 0.133145 },
                descontoSimplificado: 607.20
            },
            // [salário mensal até, alíquota sobre a parcela da faixa]
            inss: {
                faixasClt: [[1621, 0.075], [2902.84, 0.09], [4354.27, 0.12], [8475.55, 0.14]],
                tetoMensal: 8475.55,
                proLabore: 0.11
            },
            tetoPgbl: 0.12,
            dependente: 2275.08,
            educacaoPorPessoa: 3561.50,
            // fração do imposto devido: limite global e, na declaração, por fundo (criança e pessoa idosa)
            destinacao: { limite: 0.06, porFundo: 0.03 },
            // Lei 15.270/2025: acima destes valores há imposto que o cálculo não inclui
            lucros: { mensalPorEmpresa: 50000, rendaAnual: 600000 }
        }
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = REGRAS;
    else raiz.REGRAS_FISCAIS = REGRAS;
})(typeof self !== 'undefined' ? self : globalThis);
