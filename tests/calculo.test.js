const { test } = require('node:test');
const assert = require('node:assert/strict');
const { calcular, regrasDoAno, resultadoGuardado } = require('../calculo.js');

const reais = (valor) => Math.round(valor * 100) / 100;
const semRenda = { clt: null, aportesFeitos: 0, mesesRestantes: 3, empresas: [] };
const clt = (dados) => ({ salarioMensal: 0, meses: 12, basicaMensal: 0, mesesBasica: 12, outrosTributaveis: 0, ...dados });

test('CLT de R$ 10 mil por mês pode aportar R$ 14.400 em PGBL', () => {
    const r = calcular({ ...semRenda, clt: clt({ salarioMensal: 10000 }) });
    assert.equal(reais(r.renda.tributavel), 120000);
    assert.equal(reais(r.pgbl.teto), 14400);
    assert.equal(reais(r.pgbl.falta), 14400);
    assert.equal(reais(r.pgbl.parcelaMensal), 4800);
    assert.equal(reais(r.pgbl.percentualDaRenda), 48);
});

const hibrido = {
    clt: clt({ salarioMensal: 10000, basicaMensal: 500, outrosTributaveis: 2000 }),
    aportesFeitos: 1000,
    mesesRestantes: 4,
    empresas: [{ proLaboreMensal: 3000, mesesProLabore: 10, lucroMensal: 8000 }]
};

test('pró-labore aumenta o teto do PGBL e lucro distribuído não', () => {
    const r = calcular(hibrido);
    assert.equal(reais(r.renda.proLabore), 30000);
    assert.equal(reais(r.renda.lucros), 96000);
    assert.equal(reais(r.renda.tributavel), 152000);
    assert.equal(reais(r.pgbl.teto), 18240);
    assert.equal(reais(r.pgbl.aumentoPorProLabore), 3600);
    assert.equal(reais(r.empresas[0].aumentoDoTeto), 3600);
});

test('contribuições já feitas reduzem o aporte que falta', () => {
    const r = calcular(hibrido);
    assert.equal(reais(r.pgbl.basica), 6000);
    assert.equal(reais(r.pgbl.jaAportado), 7000);
    assert.equal(reais(r.pgbl.falta), 11240);
    assert.equal(reais(r.pgbl.parcelaMensal), 2810);
    assert.equal(reais(r.pgbl.percentualDaRenda), 21.62);
});

test('quem passou do teto não tem aporte a fazer', () => {
    const r = calcular({ ...hibrido, aportesFeitos: 50000 });
    assert.equal(r.pgbl.falta, 0);
    assert.equal(r.economia.doAporte, 0);
});

test('caso de referência: a economia compara a completa com a simplificada', () => {
    const r = calcular({ ...semRenda, clt: clt({ salarioMensal: 10000 }) });
    assert.equal(reais(r.deducoes.inss), 11857.1);
    assert.equal(reais(r.declaracao.simplificada), 17244.34);
    assert.equal(reais(r.declaracao.completa), 14874.64);
    assert.equal(r.declaracao.modelo, 'completa');
    assert.equal(reais(r.economia.total), 2369.7);
    assert.equal(reais(r.economia.garantida), 0);
    assert.equal(reais(r.economia.doAporte), 2369.7);
});

test('economia total é a soma da já garantida com a do aporte', () => {
    const r = calcular({ ...semRenda, clt: clt({ salarioMensal: 10000, basicaMensal: 1000 }) });
    // R$ 12.000 de previdência + INSS passam a simplificada em R$ 6.217,10
    assert.equal(reais(r.economia.garantida), 1709.7);
    assert.equal(reais(r.economia.doAporte), 660);
    assert.equal(reais(r.economia.total), 2369.7);
});

test('renda de até R$ 60 mil não paga imposto, e o PGBL não ajuda', () => {
    const r = calcular({ ...semRenda, clt: clt({ salarioMensal: 5000 }) });
    assert.equal(r.declaracao.imposto, 0);
    assert.equal(r.economia.doAporte, 0);
    assert.equal(r.pgbl.reduzImposto, false);
});

test('a redução do imposto diminui até acabar em R$ 88.200', () => {
    const simplificada = (salarioMensal) => reais(calcular({ ...semRenda, clt: clt({ salarioMensal }) }).declaracao.simplificada);
    assert.equal(simplificada(74100 / 12), 4049.72);
    assert.equal(simplificada(7350), 8499.33);
    assert.equal(simplificada(8000), 10644.34);
});

test('INSS de várias fontes respeita o teto mensal', () => {
    const empresa = { proLaboreMensal: 5000, mesesProLabore: 12, lucroMensal: 0 };
    const r = calcular({ ...semRenda, clt: clt({ salarioMensal: 5000 }), empresas: [empresa] });
    assert.equal(reais(r.deducoes.inss), 10605.9);
    const doTeto = calcular({ ...semRenda, clt: clt({ salarioMensal: 20000 }), empresas: [empresa] });
    assert.equal(reais(doTeto.deducoes.inss), 11857.1);
});

test('empate entre os modelos indica a simplificada', () => {
    const r = calcular(semRenda);
    assert.equal(r.declaracao.modelo, 'simplificada');
});

test('ano sem regras próprias usa as mais recentes como provisórias', () => {
    assert.equal(regrasDoAno(2026).provisorias, false);
    assert.equal(regrasDoAno(2027).provisorias, true);
    assert.equal(regrasDoAno(2027).ano, 2026);
});

test('cronograma concentra o aporte nos últimos meses do ano', () => {
    const { cronograma } = calcular(hibrido);
    assert.equal(cronograma.length, 12);
    assert.deepEqual(cronograma.filter((m) => m.temAporte).map((m) => m.mes), [9, 10, 11, 12]);
    assert.equal(reais(cronograma[8].proposta), 2810);
    assert.equal(cronograma[7].proposta, 0);
    assert.equal(cronograma[0].voluntaria, 1000);
    assert.equal(cronograma[1].voluntaria, 0);
    assert.equal(cronograma[9].proLabore, 3000);
    assert.equal(cronograma[10].proLabore, 0);
});

test('sem renda, tudo é zero', () => {
    const r = calcular(semRenda);
    assert.equal(r.pgbl.teto, 0);
    assert.equal(r.pgbl.percentualDaRenda, 0);
    assert.equal(r.deducoes.inss, 0);
    assert.equal(r.declaracao.imposto, 0);
    assert.ok(r.cronograma.every((m) => !m.temAporte));
});

test('meses fora do ano são limitados', () => {
    const r = calcular({ ...semRenda, mesesRestantes: 99, clt: clt({ salarioMensal: 10000, meses: 15 }) });
    assert.equal(reais(r.renda.tributavel), 120000);
    assert.equal(reais(r.pgbl.parcelaMensal), 1200);
});

test('INSS do informe substitui o calculado em todo o cálculo', () => {
    const r = calcular({ ...semRenda, clt: clt({ salarioMensal: 10000 }), inssInformado: 9857.1 });
    assert.equal(r.deducoes.inss, 9857.1);
    assert.equal(reais(r.deducoes.inssCalculado), 11857.1);
    // R$ 2.000 a menos de dedução, a 27,5%
    assert.equal(reais(r.declaracao.completa), 15424.64);
    const zero = calcular({ ...semRenda, clt: clt({ salarioMensal: 10000 }), inssInformado: 0 });
    assert.equal(zero.deducoes.inss, 0);
});

test('custo líquido do pró-labore soma IR e INSS e desconta a economia do PGBL', () => {
    const empresa = { proLaboreMensal: 2000, mesesProLabore: 12, lucroMensal: 0 };
    // salário já no teto do INSS: o pró-labore não paga mais contribuição
    const noTeto = calcular({ ...semRenda, clt: clt({ salarioMensal: 10000 }), empresas: [empresa] }).empresas[0].custo;
    assert.equal(reais(noTeto.inss), 0);
    assert.equal(reais(noTeto.ir), 6600);
    assert.equal(reais(noTeto.economiaPgbl), 792);
    assert.equal(reais(noTeto.liquido), 5808);

    // só pró-labore: paga INSS de 11% e nenhum imposto
    const isento = calcular({ ...semRenda, empresas: [empresa] }).empresas[0].custo;
    assert.equal(reais(isento.inss), 2640);
    assert.equal(reais(isento.ir), 0);
    assert.equal(reais(isento.economiaPgbl), 0);
    assert.equal(reais(isento.liquido), 2640);
});

test('empresa sem pró-labore não tem custo', () => {
    const empresa = { proLaboreMensal: 0, mesesProLabore: 12, lucroMensal: 9000 };
    const r = calcular({ ...semRenda, clt: clt({ salarioMensal: 10000 }), empresas: [empresa] });
    assert.equal(r.empresas[0].custo.liquido, 0);
});

test('com aportes já feitos acima do teto, o espaço extra conta na economia do pró-labore', () => {
    const empresa = { proLaboreMensal: 2000, mesesProLabore: 12, lucroMensal: 0 };
    const r = calcular({ ...semRenda, clt: clt({ salarioMensal: 10000 }), aportesFeitos: 50000, empresas: [empresa] });
    assert.equal(reais(r.empresas[0].custo.economiaPgbl), 792);
});

test('saúde deduz só o que não foi reembolsado', () => {
    const base = { ...semRenda, clt: clt({ salarioMensal: 10000 }) };
    const r = calcular({ ...base, saude: { pago: 10000, reembolsado: 4000 } });
    assert.equal(r.deducoes.saude, 6000);
    assert.equal(reais(r.declaracao.completa), 13224.64);
    assert.equal(reais(r.economia.total), 4019.7);
    const reembolsoMaior = calcular({ ...base, saude: { pago: 1000, reembolsado: 1500 } });
    assert.equal(reembolsoMaior.deducoes.saude, 0);
});

const comRenda = { ...semRenda, clt: clt({ salarioMensal: 10000 }) };

test('educação tem limite por pessoa', () => {
    const dependente = { nome: 'Filho', educacao: 1000, renda: 0 };
    const r = calcular({ ...comRenda, educacaoTitular: 9000, dependentes: [dependente] });
    assert.equal(reais(r.deducoes.educacao), 4561.5);
    assert.equal(reais(r.deducoes.dependentes), 2275.08);
});

test('dependente sem renda reduz o imposto, e com renda pode aumentar', () => {
    const [semRendaPropria] = calcular({ ...comRenda, dependentes: [{ nome: 'Filho', educacao: 0, renda: 0 }] }).dependentes;
    assert.equal(reais(semRendaPropria.efeito), 625.65);

    const r = calcular({ ...comRenda, dependentes: [{ nome: 'Mãe', educacao: 0, renda: 20000 }] });
    assert.equal(r.renda.dependentes, 20000);
    assert.equal(r.renda.tributavel, 140000);
    assert.equal(r.pgbl.teto, 16800);
    // 20.000 de renda, menos 2.400 de PGBL e 2.275,08 da dedução, a 27,5%
    assert.equal(reais(r.dependentes[0].efeito), -4214.35);
});

test('destinação abate o imposto até 6%, e não conta como economia', () => {
    const r = calcular({ ...comRenda, doacoesFeitas: 500 });
    assert.equal(reais(r.destinacao.limite), 892.48);
    assert.equal(r.destinacao.aproveitada, 500);
    assert.equal(r.destinacao.excedente, 0);
    assert.equal(reais(r.destinacao.disponivel), 392.48);
    assert.equal(reais(r.destinacao.disponivelPorFundo), 392.48);
    assert.equal(reais(r.declaracao.completa), 14374.64);
    assert.equal(reais(r.economia.total), 2369.7);
    assert.equal(reais(calcular(comRenda).destinacao.disponivelPorFundo), 446.24);
});

test('doação acima do limite não reduz o imposto', () => {
    const r = calcular({ ...comRenda, doacoesFeitas: 2000 });
    assert.equal(reais(r.destinacao.aproveitada), 892.48);
    assert.equal(reais(r.destinacao.excedente), 1107.52);
    assert.equal(r.destinacao.disponivel, 0);
    assert.equal(reais(r.declaracao.completa), 13982.16);
});

test('na simplificada não há destinação', () => {
    const r = calcular({ ...semRenda, clt: clt({ salarioMensal: 5000 }), doacoesFeitas: 100 });
    assert.equal(r.declaracao.modelo, 'simplificada');
    assert.equal(r.destinacao.aproveitada, 0);
    assert.equal(r.destinacao.excedente, 100);
    assert.equal(r.destinacao.disponivel, 0);
});

test('alerta de lucros só acima dos limites', () => {
    const empresa = (lucroMensal) => ({ proLaboreMensal: 0, mesesProLabore: 12, lucroMensal });
    const alertas = (...lucros) => calcular({ ...comRenda, empresas: lucros.map(empresa) }).alertas;
    assert.deepEqual(alertas(40000), { empresasAcimaDoLimite: [], rendaAnualAlta: false }); // exatos R$ 600 mil
    assert.deepEqual(alertas(40001), { empresasAcimaDoLimite: [], rendaAnualAlta: true });
    assert.deepEqual(alertas(20000, 50001), { empresasAcimaDoLimite: [1], rendaAnualAlta: true });
    assert.deepEqual(alertas(50000).empresasAcimaDoLimite, []);
});

test('declarar não sugere aporte e mostra o acerto com o imposto retido', () => {
    const base = { ...comRenda, modo: 'declarar', clt: clt({ salarioMensal: 10000, basicaMensal: 1000 }) };
    const r = calcular({ ...base, impostoRetido: 18000 });
    assert.equal(r.pgbl.falta, 0);
    assert.equal(r.deducoes.previdencia, 12000);
    // 120.000 - 11.857,10 - 12.000 = 96.142,90 de base
    assert.equal(reais(r.declaracao.imposto), 15534.64);
    assert.equal(reais(r.acerto), 2465.36);
    assert.equal(r.economia.doAporte, 0);
    assert.equal(reais(r.economia.total), 1709.7);
    assert.ok(r.cronograma.every((mes) => !mes.temAporte));
    assert.equal(reais(calcular({ ...base, impostoRetido: 15000 }).acerto), -534.64);
});

test('na declaração, a destinação desconta o que já foi doado', () => {
    const r = calcular({ ...comRenda, modo: 'declarar', doacoesFeitas: 700, clt: clt({ salarioMensal: 10000, basicaMensal: 1000 }) });
    assert.equal(reais(r.destinacao.limite), 932.08);
    assert.equal(reais(r.destinacao.disponivel), 232.08);
    assert.equal(reais(r.destinacao.disponivelPorFundo), 232.08);
});

test('imposto retido é estimado mês a mês pela tabela da fonte', () => {
    // R$ 10.000 - INSS de R$ 988,09 = R$ 9.011,91; x 27,5% - R$ 908,73 = R$ 1.569,54 por mês
    const r = calcular({ ...semRenda, clt: clt({ salarioMensal: 10000 }) });
    assert.ok(Math.abs(r.retido.calculado - 12 * 1569.54) < 0.2, r.retido.calculado);
    assert.equal(r.retido.valor, r.retido.calculado);
    // até R$ 5.000 não há retenção; em R$ 6.500 a redução é de R$ 113,18
    assert.equal(reais(calcular({ ...semRenda, clt: clt({ salarioMensal: 5000 }) }).retido.valor), 0);
    // INSS de R$ 6.500: 121,58 + 115,37 + 174,17 + 300,40 = 711,52. (5.788,48 x 27,5% - 908,73) - 113,18 = 569,92
    assert.ok(Math.abs(calcular({ ...semRenda, clt: clt({ salarioMensal: 6500 }) }).retido.valor - 12 * 569.92) < 0.5);
});

test('cada empresa retém sozinha: duas rendas pequenas não têm retenção, uma grande tem', () => {
    const empresa = (proLaboreMensal) => ({ proLaboreMensal, mesesProLabore: 12, lucroMensal: 0 });
    assert.equal(calcular({ ...semRenda, empresas: [empresa(4000), empresa(4000)] }).retido.valor, 0);
    // R$ 8.000 - INSS de R$ 880 = R$ 7.120; x 27,5% - R$ 908,73 = R$ 1.049,27 por mês
    assert.equal(reais(calcular({ ...semRenda, empresas: [empresa(8000)] }).retido.valor), 12591.24);
});

test('valor do informe substitui o retido calculado, mesmo quando é zero', () => {
    const entrada = { ...semRenda, clt: clt({ salarioMensal: 10000 }) };
    assert.equal(calcular({ ...entrada, retidoInformado: 15000 }).retido.valor, 15000);
    assert.equal(calcular({ ...entrada, retidoInformado: 0 }).retido.valor, 0);
    // plano antigo sem o campo preenchido passa a usar o calculado
    assert.ok(calcular({ ...entrada, impostoRetido: 0 }).retido.valor > 0);
});

test('a restituição mostra quanto vem do aporte', () => {
    const r = calcular({ ...semRenda, clt: clt({ salarioMensal: 10000 }), retidoInformado: 18000 });
    assert.equal(reais(r.acerto), 3125.36); // 18.000 - 14.874,64
    assert.equal(reais(r.semAporte.acerto), 755.66); // 18.000 - 17.244,34, na simplificada
    assert.equal(r.semAporte.modelo, 'simplificada');
});

test('cada dedução diz quanto tira da base e do imposto, e as partes somam o total', () => {
    const r = calcular({ ...hibrido, saude: { pago: 9000, reembolsado: 1000 }, educacaoTitular: 5000, dependentes: [{ nome: 'x', educacao: 0, renda: 0 }] });
    const item = (chave) => r.deducoes.itens.find((i) => i.chave === chave);
    assert.equal(item('saude').valor, 8000);
    assert.equal(reais(item('saude').imposto), 2200); // 27,5%
    const soma = (campo) => r.deducoes.itens.reduce((total, i) => total + i[campo], 0);
    assert.equal(reais(soma('valor')), reais(r.deducoes.total));
    // imposto sem deduções: 152.000 x 27,5% - 10.904,66
    assert.equal(reais(30895.34 - soma('imposto')), reais(r.declaracao.completa));
    assert.equal(reais(r.declaracao.base), reais(152000 - r.deducoes.total));
});

test('na simplificada a base usa o desconto padrão', () => {
    const r = calcular({ ...semRenda, modo: 'declarar', clt: clt({ salarioMensal: 10000 }) });
    assert.equal(r.declaracao.desconto, 17640);
    assert.equal(r.declaracao.base, 102360);
});

test('plano fechado antes destes campos mantém os valores guardados', () => {
    const entrada = { ...hibrido, modo: 'declarar', impostoRetido: 0 };
    const { retido, semAporte, ...antigo } = calcular({ ...entrada, retidoInformado: 0 });
    delete antigo.deducoes.itens; delete antigo.declaracao.base; delete antigo.declaracao.desconto;
    const { mensal, ...regras } = regrasDoAno(2026);
    const r = resultadoGuardado(entrada, { regras, resultado: { ...antigo, acerto: -123 } }, 2026);
    assert.equal(r.acerto, -123);
    assert.equal(r.retido.valor, 0);
    assert.ok(r.deducoes.itens.length > 0 && r.declaracao.base > 0);
});
