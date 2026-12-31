const { test } = require('node:test');
const assert = require('node:assert/strict');
const { calcular } = require('../calculo.js');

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
    assert.equal(reais(r.empresas[0].economia), 990);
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
    assert.equal(reais(r.economia.garantida), 5016);
    assert.equal(r.economia.doAporte, 0);
});

test('economia se divide entre o já aportado e o que falta', () => {
    const r = calcular(hibrido);
    assert.equal(reais(r.economia.total), 5016);
    assert.equal(reais(r.economia.garantida), 1925);
    assert.equal(reais(r.economia.doAporte), 3091);
});

test('deduções são comparadas com o desconto simplificado', () => {
    const r = calcular(hibrido);
    assert.equal(reais(r.declaracao.inss), 11420.4);
    assert.equal(reais(r.declaracao.deducoes), 29660.4);
    assert.equal(r.declaracao.descontoSimplificado, 16754.34);
});

test('cronograma concentra o aporte nos últimos meses do ano', () => {
    const { cronograma } = calcular(hibrido);
    assert.equal(cronograma.length, 12);
    assert.deepEqual(cronograma.filter((m) => m.temAporte).map((m) => m.mes), [9, 10, 11, 12]);
    assert.equal(reais(cronograma[8].proposta), 2810);
    assert.equal(cronograma[7].proposta, 0);
    assert.equal(cronograma[0].voluntaria, 1000);
    assert.equal(cronograma[1].voluntaria, 0);
});

test('sem renda, tudo é zero', () => {
    const r = calcular(semRenda);
    assert.equal(r.pgbl.teto, 0);
    assert.equal(r.pgbl.percentualDaRenda, 0);
    assert.equal(r.declaracao.inss, 0);
    assert.ok(r.cronograma.every((m) => !m.temAporte));
});

test('meses fora do ano são limitados', () => {
    const r = calcular({ ...semRenda, mesesRestantes: 99, clt: clt({ salarioMensal: 10000, meses: 15 }) });
    assert.equal(reais(r.renda.tributavel), 120000);
    assert.equal(reais(r.pgbl.parcelaMensal), 1200);
});
