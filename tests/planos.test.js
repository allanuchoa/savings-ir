const test = require('node:test');
const assert = require('node:assert/strict');
const { copiarParaAnoSeguinte, mesesQueFaltam, pessoasRepetidas } = require('../planos.js');

const entrada = {
    modo: 'planejar',
    clt: { salarioMensal: 9000, meses: 7, basicaMensal: 500, mesesBasica: 7, outrosTributaveis: 300 },
    aportesFeitos: 4000,
    inssInformado: 9000,
    impostoRetido: 8000,
    mesesRestantes: 2,
    empresas: [{ nome: 'Loja', proLaboreMensal: 2000, mesesProLabore: 5, lucroMensal: 1000 }],
    saude: { pago: 3000, reembolsado: 100 },
    educacaoTitular: 2000,
    dependentes: [{ nome: 'Bia', educacao: 3000, renda: 1200 }],
    doacoesFeitas: 150
};

test('o ano seguinte copia rendas e dependentes e zera o resto', () => {
    assert.deepEqual(copiarParaAnoSeguinte(entrada), {
        modo: 'planejar',
        clt: { salarioMensal: 9000, meses: 12, basicaMensal: 0, mesesBasica: 12, outrosTributaveis: 300 },
        empresas: [{ nome: 'Loja', proLaboreMensal: 2000, mesesProLabore: 12, lucroMensal: 1000 }],
        dependentes: [{ nome: 'Bia', educacao: 0, renda: 1200 }]
    });
    assert.equal(copiarParaAnoSeguinte({ ...entrada, clt: null }).clt, null);
});

test('meses que faltam conta o mês atual', () => {
    assert.equal(mesesQueFaltam(2026, new Date(2026, 9, 15)), 3);
    assert.equal(mesesQueFaltam(2026, new Date(2026, 11, 31)), 1);
    assert.equal(mesesQueFaltam(2027, new Date(2026, 11, 31)), 12);
    assert.equal(mesesQueFaltam(2026, new Date(2027, 2, 1)), 1);
});

const plano = (titular, ano, ...dependentes) => ({ titular, ano, dependentes });

test('avisa quando o titular de um plano é dependente em outro do mesmo ano', () => {
    const [aviso, ...resto] = pessoasRepetidas([plano('Allan', 2026, 'mãe '), plano('Mãe', 2026), plano('Mãe', 2027)]);
    assert.equal(resto.length, 0);
    assert.deepEqual(aviso, { nome: 'Mãe', ano: 2026, titular: true, dependenteEm: ['Allan'] });
});

test('avisa quando o mesmo dependente está em dois planos do mesmo ano', () => {
    assert.deepEqual(pessoasRepetidas([plano('Ana', 2026, 'Bia'), plano('Beto', 2026, 'Bia', 'Caio')]),
        [{ nome: 'Bia', ano: 2026, titular: false, dependenteEm: ['Ana', 'Beto'] }]);
});

test('não avisa em anos diferentes, sem apelido ou com apelidos distintos', () => {
    assert.deepEqual(pessoasRepetidas([plano('Ana', 2026, 'Bia', ''), plano('Ana', 2027, 'Bia'), plano('Beto', 2026, 'Bia do Beto', '')]), []);
});
