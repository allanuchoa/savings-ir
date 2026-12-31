const test = require('node:test');
const assert = require('node:assert/strict');
const { lerNumero, formatNumberBR, mascararDinheiro, mascararMeses } = require('../formato.js');

test('lê valores digitados com vírgula, ponto ou os dois', () => {
    const casos = { '10.000,50': 10000.5, '10000,5': 10000.5, '10000.50': 10000.5, '1.234': 1234, '1.234.567': 1234567, 'R$ 300,00': 300, ',5': 0.5, '12': 12 };
    for (const [texto, valor] of Object.entries(casos)) assert.equal(lerNumero(texto), valor, texto);
});

test('texto vazio ou sem número vale zero, e nunca há valor negativo', () => {
    assert.equal(lerNumero(''), 0);
    assert.equal(lerNumero('abc'), 0);
    assert.equal(lerNumero('-50'), 50);
});

test('o que é escrito na tela volta igual ao ser lido', () => {
    for (const valor of [0.01, 999.99, 1000, 1234.5, 15120, 1234567.89]) assert.equal(lerNumero(formatNumberBR(valor)), valor);
});

test('campo de valor só aceita números e separa os milhares enquanto se digita', () => {
    const casos = { asf: '', '1a2b3': '123', '10000': '10.000', '1234567': '1.234.567', '10.0005': '100.005', '10000,5': '10.000,5', '10,': '10,', '10,999': '10,99', '1,2,3': '1,23', ',5': '0,5', '007': '7', '0': '0', '-50': '50' };
    for (const [texto, esperado] of Object.entries(casos)) assert.equal(mascararDinheiro(texto), esperado, texto);
});

test('campo de meses só aceita inteiros de 0 a 12', () => {
    const casos = { asf: '', '': '', '7': '7', '12': '12', '13': '12', '99': '12', '05': '5', '1,5': '12' };
    for (const [texto, esperado] of Object.entries(casos)) assert.equal(mascararMeses(texto), esperado, texto);
});
