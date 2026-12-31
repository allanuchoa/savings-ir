// Planos gravados: titulares, anos e a troca entre o cálculo rápido e um plano aberto.
// Usa da página: lerEntrada, preencherEntrada, definirAno, formatBRL. O cálculo não passa por aqui.
(function () {
    'use strict';

    // ---------- Regras dos planos, sem tela nem banco ----------

    // Rendas e dependentes continuam; despesas, aportes e doações recomeçam do zero (padrões da página).
    function copiarParaAnoSeguinte({ clt, empresas, dependentes }) {
        return {
            modo: 'planejar',
            clt: clt && { ...clt, meses: 12, basicaMensal: 0, mesesBasica: 12 },
            empresas: empresas.map((empresa) => ({ ...empresa, mesesProLabore: 12 })),
            dependentes: dependentes.map((dependente) => ({ ...dependente, educacao: 0 }))
        };
    }

    // Meses do ano que ainda aceitam aporte, contando o atual.
    function mesesQueFaltam(ano, hoje) {
        if (ano > hoje.getFullYear()) return 12;
        return ano < hoje.getFullYear() ? 1 : 12 - hoje.getMonth();
    }

    const normalizar = (texto) => texto.trim().toLowerCase();

    // Quem aparece em mais de um lugar no mesmo ano. A pessoa é reconhecida pelo apelido.
    // planos: [{ titular, ano, dependentes: [apelido] }]
    function pessoasRepetidas(planos) {
        const pessoas = new Map();
        const pessoa = (nome, ano) => {
            const chave = `${ano} ${normalizar(nome)}`;
            if (!pessoas.has(chave)) pessoas.set(chave, { nome: nome.trim(), ano, titular: false, dependenteEm: [] });
            return pessoas.get(chave);
        };
        planos.forEach(({ titular, ano }) => { pessoa(titular, ano).titular = true; });
        planos.forEach(({ titular, ano, dependentes }) => {
            dependentes.filter((nome) => nome.trim()).forEach((nome) => pessoa(nome, ano).dependenteEm.push(titular));
        });
        return [...pessoas.values()].filter(({ titular, dependenteEm }) => dependenteEm.length + (titular ? 1 : 0) > 1);
    }

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = { copiarParaAnoSeguinte, mesesQueFaltam, pessoasRepetidas };
        return;
    }

    const el = (id) => document.getElementById(id);
    const PRIMEIRO_ANO = 2026;

    let db = null;
    let titulares = [];
    let planos = [];
    let atual = null;          // plano aberto na tela, ou null no cálculo rápido
    let gravado = '';          // entrada do plano como foi gravada, para saber se há alterações
    let rapido = null;         // cálculo rápido guardado enquanto um plano está na tela
    let naLista = false;
    let ocupado = false;

    // ---------- Banco ----------

    function explicarErro(error) {
        if (error.code === '23505') {
            return error.message.includes('apelido') ? 'Já existe um titular com este apelido.' : 'Já existe um plano deste titular para este ano.';
        }
        if (/plano fechado/.test(error.message)) return 'Este plano foi fechado em outra janela. Abra-o de novo pela lista.';
        if (error.code === '42501') return 'Seu acesso não permite gravar planos.';
        if (/fetch|network/i.test(error.message || '')) return 'Sem conexão com o servidor. O que você digitou continua na tela: tente de novo.';
        console.error('Planos:', error);
        return 'Não foi possível concluir. O que você digitou continua na tela: tente de novo.';
    }

    async function executar(consulta) {
        const { data, error } = await consulta;
        if (error) throw error;
        return data;
    }

    async function carregar() {
        [titulares, planos] = await Promise.all([
            executar(db.from('sir_titulares').select('id, apelido').order('apelido')),
            executar(db.from('sir_planos').select('*').order('ano', { ascending: false }))
        ]);
    }

    // Uma ação por vez; a falha aparece em `saida` e nada do que está na tela se perde.
    async function tentar(acao, saida = 'planoMensagem') {
        if (ocupado) return;
        ocupado = true;
        el('areaPlanos').setAttribute('aria-busy', 'true');
        mostrarMensagem('', false, saida);
        try {
            await acao();
        } catch (error) {
            mostrarMensagem(explicarErro(error), true, saida);
        } finally {
            ocupado = false;
            el('areaPlanos').removeAttribute('aria-busy');
        }
    }

    // ---------- Tela ----------

    function mostrarMensagem(texto, erro = false, id = 'planoMensagem') {
        el(id).textContent = texto;
        el(id).hidden = !texto;
        el(id).className = `text-sm ${erro ? 'text-rose-300' : 'text-emerald-300'}`;
    }

    function criar(tag, classe, texto) {
        const no = document.createElement(tag);
        no.className = classe;
        if (texto !== undefined) no.textContent = texto;
        return no;
    }

    function botao(texto, aoClicar, classe = 'plano-botao') {
        const no = criar('button', classe, texto);
        no.type = 'button';
        no.addEventListener('click', aoClicar);
        return no;
    }

    const apelidoDe = (plano) => titulares.find((titular) => titular.id === plano.titular_id)?.apelido ?? '';
    const alterado = () => atual !== null && JSON.stringify(lerEntrada()) !== gravado;
    // Durante uma gravação não se troca de tela, para o resultado não cair no plano errado.
    const podeSair = () => !ocupado && (!alterado() || confirm('Há alterações não salvas neste plano. Sair e descartar?'));

    function desenhar() {
        document.body.classList.toggle('vendo-lista', naLista);
        document.body.classList.toggle('com-plano', atual !== null);
        document.body.classList.toggle('plano-fechado', Boolean(atual?.fechamento));
        el('abaRapido').setAttribute('aria-pressed', String(!naLista && !atual));
        el('abaPlanos').setAttribute('aria-pressed', String(naLista || atual !== null));
        el('btnSalvarComoPlano').hidden = naLista || atual !== null;
        el('barraPlano').hidden = naLista || atual === null;
        el('listaPlanos').hidden = !naLista;
        if (naLista) desenharLista();
        desenharRepetidas();
        if (atual) desenharBarra();
    }

    function desenharBarra() {
        el('planoTitulo').textContent = `${apelidoDe(atual)} · ${atual.ano}`;
        const seguinte = planoSeguinte();
        el('btnAnoSeguinte').textContent = seguinte ? `Abrir ${seguinte.ano}` : `Criar ${atual.ano + 1}`;
        el('btnAnoSeguinte').hidden = !seguinte && atual.ano + 1 > ultimoAno();
        atualizarEstado();
    }

    // Na lista, todos os avisos; com um plano aberto, só os que envolvem este plano, já com o que está na tela.
    function desenharRepetidas() {
        const todos = planos.map((plano) => ({
            titular: apelidoDe(plano),
            ano: plano.ano,
            dependentes: (plano.id === atual?.id ? lerEntrada() : plano.entrada).dependentes.map(({ nome }) => nome)
        }));
        const envolve = ({ nome, ano, titular, dependenteEm }) => ano === atual.ano &&
            (dependenteEm.includes(apelidoDe(atual)) || (titular && normalizar(nome) === normalizar(apelidoDe(atual))));
        const avisos = pessoasRepetidas(todos).filter((aviso) => naLista || (atual && envolve(aviso)));

        el('avisoRepetidas').hidden = avisos.length === 0;
        el('avisoRepetidas').replaceChildren(...avisos.map(({ nome, ano, titular, dependenteEm }) => {
            const onde = dependenteEm.map((dono) => `${dono} · ${ano}`).join(' e ');
            return criar('p', '', `${nome} ${titular ? `é titular do plano ${nome} · ${ano} e também ` : ''}é dependente em ${onde}.`);
        }), ...(avisos.length ? [criar('p', 'text-xs', 'Cada pessoa só pode constar em uma declaração por ano. Se forem pessoas diferentes, mude um dos apelidos.')] : []));
    }

    function atualizarEstado() {
        if (!atual) return;
        desenharRepetidas();
        const mudou = alterado();
        const { modo } = lerEntrada();
        el('btnPlanejar').setAttribute('aria-pressed', String(modo === 'planejar'));
        el('btnDeclarar').setAttribute('aria-pressed', String(modo === 'declarar'));
        el('printPlano').textContent = `Titular: ${apelidoDe(atual)} · ${modo === 'declarar' ? 'Declaração' : 'Planejamento'}${atual.fechamento ? ' · Plano fechado' : ''}`;
        const fechado = atual.fechamento;
        el('planoEstado').textContent = fechado ? `Fechado em ${new Date(fechado.em).toLocaleDateString('pt-BR')}` : mudou ? 'Alterações não salvas' : 'Salvo';
        el('btnPlanejar').disabled = el('btnDeclarar').disabled = Boolean(fechado);
        el('btnFecharPlano').hidden = Boolean(fechado) || modo !== 'declarar';
        el('btnReabrirPlano').hidden = !fechado;
        el('planoEstado').className = `text-xs ${mudou ? 'text-amber-300' : 'text-slate-400'}`;
        el('btnSalvarPlano').disabled = !mudou;
    }

    function desenharLista() {
        const lista = el('listaTitulares');
        lista.replaceChildren(...titulares.map((titular) => {
            const dele = planos.filter((plano) => plano.titular_id === titular.id);
            const cartao = criar('div', 'glass-card rounded-2xl p-4 sm:p-5 space-y-3');
            const topo = criar('div', 'flex items-center justify-between gap-3');
            topo.append(
                criar('h3', 'text-base font-bold text-white break-words min-w-0', titular.apelido),
                botao('Excluir titular', () => excluirTitular(titular, dele.length), 'plano-botao plano-botao-perigo')
            );
            const anos = criar('div', 'flex flex-wrap gap-2');
            anos.append(...dele.map((plano) => botao(rotuloDoPlano(plano), () => abrir(plano))));
            if (dele.length === 0) anos.append(criar('p', 'text-xs text-slate-400', 'Nenhum plano.'));
            cartao.append(topo, anos);
            return cartao;
        }));
        if (titulares.length === 0) {
            lista.append(criar('p', 'text-sm text-slate-400', 'Você ainda não tem planos. Crie um para cada pessoa cuja declaração você acompanha.'));
        }
    }

    const planoSeguinte = () => planos.find((plano) => plano.titular_id === atual.titular_id && plano.ano === atual.ano + 1);
    const ultimoAno = () => Math.max(new Date().getFullYear(), PRIMEIRO_ANO) + 1;
    const rotuloDoPlano = (plano) => (plano.fechamento ? `${plano.ano} · Fechado` : String(plano.ano));

    // ---------- Navegação ----------

    function mostrarNaTela(plano) {
        atual = plano;
        naLista = false;
        definirAno(plano.ano);
        const faltam = mesesQueFaltam(plano.ano, new Date());
        const mesesRestantes = plano.fechamento ? plano.entrada.mesesRestantes : Math.min(plano.entrada.mesesRestantes, faltam);
        preencherEntrada({ ...plano.entrada, mesesRestantes }, plano.fechamento);
        gravado = JSON.stringify(lerEntrada());
        desenhar();
        window.scrollTo(0, 0);
    }

    function abrir(plano) {
        if (!podeSair()) return;
        if (!atual && !rapido) rapido = lerEntrada();
        mostrarMensagem('');
        mostrarNaTela(plano);
    }

    function fecharTela() {
        atual = null;
        el('printPlano').textContent = '';
        definirAno(null);
        if (rapido) preencherEntrada(rapido);
        rapido = null;
    }

    function irParaRapido() {
        if (!podeSair()) return;
        if (atual) fecharTela();
        naLista = false;
        mostrarMensagem('');
        desenhar();
    }

    function irParaLista() {
        if (naLista || !podeSair()) return;
        if (atual) fecharTela();
        naLista = true;
        mostrarMensagem('');
        desenhar();
        // outra aba ou outro aparelho pode ter mudado os planos
        carregar().then(desenhar, (error) => mostrarMensagem(explicarErro(error), true));
    }

    // ---------- Ações ----------

    let entradaNova = null;    // função que devolve os dados do plano a criar

    function abrirDialogo(titulo, dados, apelido = '', ano = null) {
        entradaNova = dados;
        el('dialogoTitulo').textContent = titulo;
        el('dialogoApelido').value = apelido;
        el('dialogoApelidos').replaceChildren(...titulares.map(({ apelido: nome }) => {
            const opcao = document.createElement('option');
            opcao.value = nome;
            return opcao;
        }));
        const ultimo = ultimoAno();
        el('dialogoAno').replaceChildren(...Array.from({ length: ultimo - PRIMEIRO_ANO + 1 }, (_, i) => new Option(PRIMEIRO_ANO + i)));
        el('dialogoAno').value = String(ano ?? ultimo - 1);
        el('dialogoApelido').readOnly = ano !== null;
        el('dialogoAno').disabled = ano !== null;
        el('dialogoCopiarLinha').hidden = ano === null;
        el('dialogoCopiar').checked = true;
        mostrarMensagem('', false, 'dialogoErro');
        el('dialogoPlano').showModal();
    }

    function irParaAnoSeguinte() {
        const seguinte = planoSeguinte();
        if (seguinte) return abrir(seguinte);
        if (!podeSair()) return;
        const anterior = atual;
        abrirDialogo(`Começar ${anterior.ano + 1}`,
            () => (el('dialogoCopiar').checked ? copiarParaAnoSeguinte(anterior.entrada) : {}),
            apelidoDe(anterior), anterior.ano + 1);
    }

    async function criarPlano(evento) {
        evento.preventDefault();
        const apelido = el('dialogoApelido').value.trim();
        const ano = Number(el('dialogoAno').value);
        if (!apelido) return mostrarMensagem('Informe um apelido.', true, 'dialogoErro');

        await tentar(async () => {
            let titular = titulares.find((item) => normalizar(item.apelido) === normalizar(apelido));
            if (!titular) {
                titular = await executar(db.from('sir_titulares').insert({ apelido }).select('id, apelido').single());
                titulares.push(titular);
            }
            const base = { ...ENTRADA_VAZIA, ...entradaNova() };
            const modo = ano < new Date().getFullYear() ? 'declarar' : base.modo;
            const entrada = { ...base, modo, mesesRestantes: ano > new Date().getFullYear() ? 12 : Math.min(base.mesesRestantes, mesesQueFaltam(ano, new Date())) };
            const plano = await executar(db.from('sir_planos').insert({ titular_id: titular.id, ano, entrada }).select().single());
            planos.unshift(plano);
            el('dialogoPlano').close();
            if (!atual && !rapido) rapido = lerEntrada();
            mostrarNaTela(plano);
            mostrarMensagem('Plano criado.');
        }, 'dialogoErro');
    }

    async function gravar(campos) {
        const plano = await executar(db.from('sir_planos').update(campos).eq('id', atual.id).select().single());
        planos = planos.map((item) => (item.id === plano.id ? plano : item));
        atual = plano;
    }

    function salvar() {
        return tentar(async () => {
            const entrada = lerEntrada();
            await gravar({ entrada });
            gravado = JSON.stringify(entrada);
            desenhar();
            mostrarMensagem('Plano salvo.');
        });
    }

    function fecharPlano() {
        if (!confirm('Fechar o plano? Ele guarda os valores, o resultado e as regras de hoje e passa a ser só leitura. Você pode reabrir para retificar.')) return;
        tentar(async () => {
            const entrada = lerEntrada();
            const regras = Calculo.regrasDoAno(atual.ano);
            await gravar({ entrada, fechamento: { em: new Date().toISOString(), regras, resultado: Calculo.calcular(entrada, regras) } });
            mostrarNaTela(atual);
            mostrarMensagem('Plano fechado.');
        });
    }

    function reabrirPlano() {
        if (!confirm('Reabrir o plano? O resultado guardado no fechamento é descartado e volta a ser calculado com as regras atuais.')) return;
        tentar(async () => {
            await gravar({ fechamento: null });
            mostrarNaTela(atual);
            mostrarMensagem('Plano reaberto.');
        });
    }

    function excluirPlano() {
        if (!confirm(`Excluir o plano ${el('planoTitulo').textContent}? Não dá para desfazer.`)) return;
        tentar(async () => {
            await executar(db.from('sir_planos').delete().eq('id', atual.id));
            planos = planos.filter((plano) => plano.id !== atual.id);
            fecharTela();
            naLista = true;
            desenhar();
            mostrarMensagem('Plano excluído.');
        });
    }

    function excluirTitular(titular, quantidade) {
        const planosDela = quantidade === 0 ? '' : ` e ${quantidade} ${quantidade === 1 ? 'plano' : 'planos'}`;
        if (!confirm(`Excluir ${titular.apelido}${planosDela}? Não dá para desfazer.`)) return;
        tentar(async () => {
            await executar(db.from('sir_titulares').delete().eq('id', titular.id));
            titulares = titulares.filter((item) => item !== titular);
            planos = planos.filter((plano) => plano.titular_id !== titular.id);
            desenhar();
            mostrarMensagem('Titular excluído.');
        });
    }

    // ---------- Início ----------

    async function iniciar() {
        db = getSupabaseClient();
        const { data } = (await db?.auth.getSession()) ?? {};
        // Convidado usa só o cálculo rápido; o banco também recusa a gravação.
        if (!data?.session || data.session.user.is_anonymous) return;

        el('abaRapido').addEventListener('click', irParaRapido);
        el('abaPlanos').addEventListener('click', irParaLista);
        el('btnSalvarComoPlano').addEventListener('click', () => abrirDialogo('Salvar como plano', lerEntrada));
        el('btnNovoPlano').addEventListener('click', () => abrirDialogo('Novo plano', () => ({ mesesRestantes: 12 })));
        el('btnSalvarPlano').addEventListener('click', salvar);
        el('btnPlanejar').addEventListener('click', () => definirModo('planejar'));
        el('btnDeclarar').addEventListener('click', () => definirModo('declarar'));
        el('btnAnoSeguinte').addEventListener('click', irParaAnoSeguinte);
        el('btnFecharPlano').addEventListener('click', fecharPlano);
        el('btnReabrirPlano').addEventListener('click', reabrirPlano);
        el('btnExcluirPlano').addEventListener('click', excluirPlano);
        el('dialogoCancelar').addEventListener('click', () => el('dialogoPlano').close());
        el('dialogoForm').addEventListener('submit', criarPlano);
        window.addEventListener('beforeunload', (evento) => { if (alterado()) evento.preventDefault(); });
        window.aoRecalcular = atualizarEstado;

        el('areaPlanos').hidden = false;
        desenhar();
        await tentar(carregar);
    }

    window.addEventListener('load', iniciar);
})();
