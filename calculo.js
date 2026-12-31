// Cálculo do Savings IR. Funções puras: sem tela, rede ou banco.
// Usado pela página (script global) e pelos testes (require).
(function (raiz) {
    'use strict';

    const PERCENTUAL_TETO_PGBL = 0.12;
    const ALIQUOTA = 0.275;
    const DESCONTO_SIMPLIFICADO = 16754.34;
    const ALIQUOTA_INSS = 0.11;
    const TETO_INSS_MENSAL = 951.70;
    const SEM_CLT = { salarioMensal: 0, meses: 0, basicaMensal: 0, mesesBasica: 0, outrosTributaveis: 0 };

    const limitar = (valor, minimo, maximo) => Math.min(maximo, Math.max(minimo, valor));
    const somar = (lista, campo) => lista.reduce((total, item) => total + item[campo], 0);

    function calcularEmpresa(empresa) {
        const proLabore = empresa.proLaboreMensal * empresa.mesesProLabore;
        const aumentoDoTeto = proLabore * PERCENTUAL_TETO_PGBL;
        return {
            proLabore,
            proLaboreMensal: empresa.proLaboreMensal,
            lucros: empresa.lucroMensal * 12,
            aumentoDoTeto,
            economia: aumentoDoTeto * ALIQUOTA
        };
    }

    function calcular(entrada) {
        const clt = entrada.clt || SEM_CLT;
        const mesesSalario = limitar(clt.meses, 0, 12);
        const mesesBasica = limitar(clt.mesesBasica, 0, 12);
        const mesesRestantes = limitar(entrada.mesesRestantes, 1, 12);
        const empresas = entrada.empresas.map(calcularEmpresa);

        const salarios = clt.salarioMensal * mesesSalario;
        const rendaClt = salarios + clt.outrosTributaveis;
        const proLabore = somar(empresas, 'proLabore');
        const proLaboreMensal = somar(empresas, 'proLaboreMensal');
        const tributavel = rendaClt + proLabore;
        const rendaMensal = clt.salarioMensal + proLaboreMensal;

        const teto = tributavel * PERCENTUAL_TETO_PGBL;
        const basica = clt.basicaMensal * mesesBasica;
        const jaAportado = basica + entrada.aportesFeitos;
        const falta = Math.max(0, teto - jaAportado);
        const parcelaMensal = falta / mesesRestantes;
        const percentualDaRenda = rendaMensal > 0 ? (parcelaMensal / rendaMensal) * 100 : 0;

        const temRendaDoTrabalho = Boolean(entrada.clt) || proLabore > 0;
        const inss = temRendaDoTrabalho ? Math.min(TETO_INSS_MENSAL, rendaMensal * ALIQUOTA_INSS) * 12 : 0;

        const cronograma = Array.from({ length: 12 }, (_, i) => {
            const mes = i + 1;
            const temAporte = mes > 12 - mesesRestantes && falta > 0;
            return {
                mes,
                temAporte,
                salario: mes <= mesesSalario ? clt.salarioMensal : 0,
                proLabore: proLaboreMensal,
                basica: mes <= mesesBasica ? clt.basicaMensal : 0,
                voluntaria: mes === 1 ? entrada.aportesFeitos : 0,
                proposta: temAporte ? parcelaMensal : 0,
                percentualDaRenda: temAporte ? percentualDaRenda : 0
            };
        });

        return {
            renda: { salarios, clt: rendaClt, proLabore, proLaboreMensal, lucros: somar(empresas, 'lucros'), tributavel },
            empresas,
            pgbl: {
                teto,
                aumentoPorProLabore: somar(empresas, 'aumentoDoTeto'),
                basica,
                aportesFeitos: entrada.aportesFeitos,
                jaAportado,
                falta,
                mesesRestantes,
                parcelaMensal,
                percentualDaRenda
            },
            economia: {
                total: teto * ALIQUOTA,
                garantida: Math.min(teto, jaAportado) * ALIQUOTA,
                doAporte: falta * ALIQUOTA
            },
            declaracao: { inss, deducoes: inss + teto, descontoSimplificado: DESCONTO_SIMPLIFICADO },
            cronograma
        };
    }

    const api = { calcular };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else raiz.Calculo = api;
})(typeof self !== 'undefined' ? self : globalThis);
