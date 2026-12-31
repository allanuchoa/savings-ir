const test = require('node:test');
const assert = require('node:assert/strict');
const { copiarParaAnoSeguinte, mesesQueFaltam } = require('../planos.js');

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
