// Cálculo do Savings IR. Funções puras: sem tela, rede ou banco.
// Usado pela página (scripts globais, depois de regras.js) e pelos testes (require).
(function (raiz) {
    'use strict';

    const emNode = typeof module !== 'undefined' && module.exports;
    const REGRAS = emNode ? require('./regras.js') : raiz.REGRAS_FISCAIS;
    const SEM_CLT = { salarioMensal: 0, meses: 0, basicaMensal: 0, mesesBasica: 0, outrosTributaveis: 0 };
    const CENTAVO = 0.005;

    const limitar = (valor, minimo, maximo) => Math.min(maximo, Math.max(minimo, valor));
    const somar = (lista, campo) => lista.reduce((total, item) => total + item[campo], 0);
    const doAno = (valor) => Array.from({ length: 12 }, (_, i) => valor(i + 1));

    // Regras do ano pedido ou, se ainda não existirem, as mais recentes, marcadas como provisórias.
    function regrasDoAno(ano) {
        const anos = Object.keys(REGRAS).map(Number);
        const usado = REGRAS[ano] ? Number(ano) : Math.max(...anos);
        return { ano: usado, provisorias: usado !== Number(ano), ...REGRAS[usado] };
    }

    function calcularImposto(base, rendaTributavel, regras) {
        const valor = Math.max(0, base);
        const [, aliquota, parcela] = regras.faixas.find(([ate]) => ate === null || valor <= ate);
        const bruto = Math.max(0, valor * aliquota - parcela);

        const { rendaIsenta, maxima, rendaLimite, constante, fator } = regras.reducao;
        let reducao = 0;
        if (rendaTributavel <= rendaIsenta) reducao = maxima;
        else if (rendaTributavel <= rendaLimite) reducao = Math.max(0, constante - fator * rendaTributavel);

        return Math.max(0, bruto - reducao);
    }

    function inssDoSalario(salario, regras) {
        let total = 0;
        let anterior = 0;
        for (const [ate, aliquota] of regras.inss.faixasClt) {
            if (salario > anterior) total += (Math.min(salario, ate) - anterior) * aliquota;
            anterior = ate;
        }
        return total;
    }

    // Salário e pró-labore dividem o mesmo teto mensal; o salário conta primeiro.
    // Decreto 3.048/1999, art. 216, §§ 26 e 28, e art. 216-A, § 2º.
    function inssAnual(rendaMensal, regras) {
        return rendaMensal.reduce((total, { salario, proLabore }) => {
            const espaco = Math.max(0, regras.inss.tetoMensal - salario);
            return total + inssDoSalario(salario, regras) + Math.min(proLabore, espaco) * regras.inss.proLabore;
        }, 0);
    }

    // Estimativa do imposto retido no ano: cada fonte pagadora retém sozinha, mês a mês, sem somar as outras.
    // Fica de fora o que a página não sabe: 13º e dependentes informados à empresa.
    function retencaoAnual(clt, empresas, regras) {
        const { mensal, inss } = regras;
        const retido = (renda, deducoes) => calcularImposto(renda - Math.max(deducoes, mensal.descontoSimplificado), renda, mensal);
        const mesesDeOutros = clt.meses || 12;
        return doAno((mes) => {
            const salario = mes <= clt.meses ? clt.salarioMensal : 0;
            const outros = mes <= mesesDeOutros ? clt.outrosTributaveis / mesesDeOutros : 0;
            const basica = mes <= clt.mesesBasica ? clt.basicaMensal : 0;
            let espaco = Math.max(0, inss.tetoMensal - salario);
            return empresas.filter((empresa) => mes <= empresa.meses).reduce((total, { proLaboreMensal }) => {
                const contribuicao = Math.min(proLaboreMensal, espaco);
                espaco -= contribuicao;
                return total + retido(proLaboreMensal, contribuicao * inss.proLabore);
            }, retido(salario + outros, inssDoSalario(salario, regras) + basica));
        }).reduce((total, valor) => total + valor, 0);
    }

    function distribuirRenda(clt, empresas) {
        return doAno((mes) => ({
            salario: mes <= clt.meses ? clt.salarioMensal : 0,
            proLabore: somar(empresas.filter((empresa) => mes <= empresa.meses), 'proLaboreMensal')
        }));
    }

    function escolherModelo(simplificada, completa) {
        const modelo = completa < simplificada - CENTAVO ? 'completa' : 'simplificada';
        return { simplificada, completa, modelo, imposto: modelo === 'completa' ? completa : simplificada };
    }

    const descontoSimplificado = (tributavel, { simplificada }) => Math.min(tributavel * simplificada.percentual, simplificada.limite);

    // Imposto nos dois modelos de declaração; vale o menor.
    function apurar(tributavel, deducoes, regras) {
        const simplificada = calcularImposto(tributavel - descontoSimplificado(tributavel, regras), tributavel, regras);
        const completa = calcularImposto(tributavel - deducoes, tributavel, regras);
        return escolherModelo(simplificada, completa);
    }

    // Doações abatem o imposto da completa até o limite. A economia é medida antes delas: destinar não gera ganho.
    function destinar({ simplificada, completa }, doado, regras) {
        const limite = completa * regras.destinacao.limite;
        const declaracao = escolherModelo(simplificada, completa - Math.min(doado, limite));
        const vale = declaracao.modelo === 'completa';
        const aproveitada = vale ? Math.min(doado, limite) : 0;
        const disponivel = vale ? limite - aproveitada : 0;
        return {
            declaracao,
            destinacao: {
                doado,
                limite,
                aproveitada,
                excedente: doado - aproveitada,
                disponivel,
                disponivelPorFundo: Math.min(disponivel, completa * regras.destinacao.porFundo)
            }
        };
    }

    function calcular(entrada, regras = regrasDoAno(Infinity)) {
        const informado = entrada.clt || SEM_CLT;
        const clt = {
            ...informado,
            meses: limitar(informado.meses, 0, 12),
            mesesBasica: limitar(informado.mesesBasica, 0, 12)
        };
        const mesesRestantes = limitar(entrada.mesesRestantes, 1, 12);

        const empresas = entrada.empresas.map((empresa) => {
            const meses = limitar(empresa.mesesProLabore, 0, 12);
            const proLabore = empresa.proLaboreMensal * meses;
            return {
                meses,
                proLabore,
                proLaboreMensal: empresa.proLaboreMensal,
                lucros: empresa.lucroMensal * 12,
                aumentoDoTeto: proLabore * regras.tetoPgbl
            };
        });

        const rendaMensal = distribuirRenda(clt, empresas);
        const salarios = clt.salarioMensal * clt.meses;
        const rendaClt = salarios + clt.outrosTributaveis;
        const proLabore = somar(empresas, 'proLabore');
        const lucros = somar(empresas, 'lucros');
        const dependentes = (entrada.dependentes ?? []).map(({ educacao, renda }) => ({
            renda,
            educacao: Math.min(educacao, regras.educacaoPorPessoa)
        }));
        const rendaDependentes = somar(dependentes, 'renda');
        const tributavel = rendaClt + proLabore + rendaDependentes;
        const referenciaMensal = clt.salarioMensal + somar(empresas, 'proLaboreMensal');

        const basica = clt.basicaMensal * clt.mesesBasica;
        const jaAportado = basica + entrada.aportesFeitos;
        const teto = tributavel * regras.tetoPgbl;
        // Um ano que já terminou não aceita mais aporte.
        const falta = entrada.modo === 'declarar' ? 0 : Math.max(0, teto - jaAportado);
        const parcelaMensal = falta / mesesRestantes;
        const percentualDaRenda = referenciaMensal > 0 ? (parcelaMensal / referenciaMensal) * 100 : 0;

        const inssCalculado = inssAnual(rendaMensal, regras);
        const inss = entrada.inssInformado ?? inssCalculado;
        const saude = Math.max(0, (entrada.saude?.pago ?? 0) - (entrada.saude?.reembolsado ?? 0));
        const educacao = Math.min(entrada.educacaoTitular ?? 0, regras.educacaoPorPessoa) + somar(dependentes, 'educacao');
        const deducaoDependentes = dependentes.length * regras.dependente;
        const outrasDeducoes = saude + educacao + deducaoDependentes;
        const deduzidoHoje = Math.min(teto, jaAportado);
        const previdencia = deduzidoHoje + falta;
        const hoje = apurar(tributavel, inss + deduzidoHoje + outrasDeducoes, regras);
        const comAporte = apurar(tributavel, inss + previdencia + outrasDeducoes, regras);
        const { declaracao, destinacao } = destinar(comAporte, entrada.doacoesFeitas ?? 0, regras);
        const doAporte = hoje.imposto - comAporte.imposto;

        // Quanto cada dedução tira da base e do imposto da completa, uma depois da outra: as partes somam o total.
        let deduzido = 0;
        const itens = [
            ['inss', inss], ['pgbl', deduzidoHoje], ['saude', saude], ['educacao', educacao],
            ['dependentes', deducaoDependentes], ['aporte', falta]
        ].map(([chave, valor]) => {
            const antes = calcularImposto(tributavel - deduzido, tributavel, regras);
            deduzido += valor;
            return { chave, valor, imposto: antes - calcularImposto(tributavel - deduzido, tributavel, regras) };
        });

        const retidoCalculado = retencaoAnual(clt, empresas, regras);
        // Planos antigos guardam `impostoRetido`, em que zero queria dizer "não preenchido".
        const retido = entrada.retidoInformado ?? (entrada.impostoRetido || retidoCalculado);
        const semAporte = destinar(hoje, entrada.doacoesFeitas ?? 0, regras).declaracao;
        const desconto = descontoSimplificado(tributavel, regras);
        const deducoesTotais = inss + previdencia + outrasDeducoes;

        // Quanto custa o pró-labore de uma empresa, mantido todo o resto.
        function custoDoProLabore(empresa) {
            const outras = empresas.filter((outra) => outra !== empresa);
            const inssDela = inssCalculado - inssAnual(distribuirRenda(clt, outras), regras);
            const previdenciaSem = Math.min(teto - empresa.aumentoDoTeto, previdencia);
            const sem = apurar(tributavel - empresa.proLabore, Math.max(0, inss - inssDela) + previdenciaSem + outrasDeducoes, regras);
            const semEspacoExtra = apurar(tributavel, inss + previdenciaSem + outrasDeducoes, regras);

            const ir = semEspacoExtra.imposto - sem.imposto;
            const economiaPgbl = semEspacoExtra.imposto - comAporte.imposto;
            return { ir, inss: inssDela, economiaPgbl, liquido: ir + inssDela - economiaPgbl };
        }

        // Quanto o imposto cai (ou sobe, se negativo) por incluir o dependente. Não separa os gastos de saúde dele.
        function efeitoDoDependente({ renda, educacao: educacaoDele }) {
            const previdenciaSem = Math.min(teto - renda * regras.tetoPgbl, previdencia);
            const deducoesSem = outrasDeducoes - regras.dependente - educacaoDele;
            return apurar(tributavel - renda, inss + previdenciaSem + deducoesSem, regras).imposto - comAporte.imposto;
        }

        const cronograma = rendaMensal.map((renda, i) => {
            const mes = i + 1;
            const temAporte = mes > 12 - mesesRestantes && falta > 0;
            return {
                mes,
                temAporte,
                ...renda,
                basica: mes <= clt.mesesBasica ? clt.basicaMensal : 0,
                voluntaria: mes === 1 ? entrada.aportesFeitos : 0,
                proposta: temAporte ? parcelaMensal : 0,
                percentualDaRenda: temAporte ? percentualDaRenda : 0
            };
        });

        return {
            renda: { salarios, clt: rendaClt, proLabore, lucros, dependentes: rendaDependentes, tributavel },
            empresas: empresas.map((empresa) => ({ ...empresa, custo: custoDoProLabore(empresa) })),
            dependentes: dependentes.map((dependente) => ({ efeito: efeitoDoDependente(dependente) })),
            pgbl: {
                teto,
                aumentoPorProLabore: somar(empresas, 'aumentoDoTeto'),
                basica,
                aportesFeitos: entrada.aportesFeitos,
                jaAportado,
                falta,
                mesesRestantes,
                parcelaMensal,
                percentualDaRenda,
                reduzImposto: doAporte > CENTAVO
            },
            deducoes: { inss, inssCalculado, previdencia, saude, educacao, dependentes: deducaoDependentes, total: deducoesTotais, itens },
            declaracao: { ...declaracao, desconto, base: Math.max(0, tributavel - (declaracao.modelo === 'completa' ? deducoesTotais : desconto)) },
            retido: { valor: retido, calculado: retidoCalculado },
            destinacao,
            acerto: retido - declaracao.imposto, // positivo: a restituir; negativo: a pagar
            semAporte: { acerto: retido - semAporte.imposto, modelo: semAporte.modelo },
            economia: {
                total: comAporte.simplificada - comAporte.imposto,
                garantida: hoje.simplificada - hoje.imposto,
                doAporte
            },
            alertas: {
                empresasAcimaDoLimite: entrada.empresas.flatMap((empresa, i) => (empresa.lucroMensal > regras.lucros.mensalPorEmpresa ? [i] : [])),
                rendaAnualAlta: rendaClt + proLabore + lucros > regras.lucros.rendaAnual
            },
            cronograma
        };
    }

    // Resultado de um plano fechado, como foi guardado. O que ainda não existia no fechamento é completado
    // com as regras guardadas, sem mudar nenhum valor daquele momento.
    function resultadoGuardado(entrada, { regras, resultado }, ano) {
        if (resultado.retido) return resultado;
        const completo = calcular({ retidoInformado: entrada.impostoRetido ?? 0, ...entrada }, { ...regrasDoAno(ano), ...regras });
        return {
            ...completo,
            ...resultado,
            deducoes: { ...completo.deducoes, ...resultado.deducoes },
            declaracao: { ...completo.declaracao, ...resultado.declaracao }
        };
    }

    const api = { calcular, regrasDoAno, resultadoGuardado };
    if (emNode) module.exports = api;
    else raiz.Calculo = api;
})(typeof self !== 'undefined' ? self : globalThis);
