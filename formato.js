// Números no formato brasileiro: leitura do que foi digitado e escrita na tela.
(function (raiz) {
    'use strict';

    // Aceita "10.000,50", "10000,5" e "10000.50". Ponto seguido de três dígitos separa milhares.
    function lerNumero(texto) {
        const limpo = String(texto).replace(/[^\d.,]/g, '');
        const normal = limpo.includes(',')
            ? limpo.replace(/\./g, '').replace(',', '.')
            : /^\d*\.\d{1,2}$/.test(limpo) ? limpo : limpo.replace(/\./g, '');
        return parseFloat(normal) || 0;
    }

    function formatNumberBR(valor, casas = 2) {
        return (Number(valor) || 0).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
    }

    function formatBRL(valor) {
        return (Number(valor) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    }

    // Enquanto se digita: só números e uma vírgula, com os milhares separados. "10000,5" vira "10.000,5".
    function mascararDinheiro(texto) {
        const [inteiro, ...decimais] = texto.replace(/[^\d,]/g, '').split(',');
        const milhares = inteiro.replace(/^0+(?=\d)/, '').slice(0, 11).replace(/\B(?=(\d{3})+$)/g, '.');
        return decimais.length ? `${milhares || '0'},${decimais.join('').slice(0, 2)}` : milhares;
    }

    // Meses: só inteiros, de 0 a 12
    function mascararMeses(texto) {
        const digitos = texto.replace(/\D/g, '');
        return digitos && String(Math.min(12, Number(digitos)));
    }

    const api = { lerNumero, formatNumberBR, formatBRL, mascararDinheiro, mascararMeses };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else Object.assign(raiz, api);
})(typeof self !== 'undefined' ? self : globalThis);
