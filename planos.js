// Planos gravados: titulares, anos e a troca entre o cálculo rápido e um plano aberto.
// Usa da página: lerEntrada, preencherEntrada, definirAno, definirModo, rotuloDoAcerto, formatBRL. O cálculo não passa por aqui.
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
    let carregado = false;     // evita dizer "sem planos" antes de a lista chegar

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
        carregado = true;
    }

    // Uma ação por vez; a falha aparece em `saida` e nada do que está na tela se perde.
    // Enquanto espera o banco, os `botoes` da ação ficam travados e dizem o que está acontecendo.
    async function tentar(acao, { saida = 'planoMensagem', botoes = [], andamento = '' } = {}) {
        if (ocupado) return;
        ocupado = true;
        el('areaPlanos').setAttribute('aria-busy', 'true');
        const antes = botoes.map((botao) => [botao, botao.textContent]);
        botoes.forEach((botao) => {
            botao.disabled = true;
            botao.classList.add('botao-ocupado');
            botao.textContent = andamento;
        });
        mostrarMensagem('', false, saida);
        try {
            await acao();
        } catch (error) {
            mostrarMensagem(explicarErro(error), true, saida);
        } finally {
            ocupado = false;
            el('areaPlanos').removeAttribute('aria-busy');
            antes.forEach(([botao, texto]) => {
                botao.disabled = false;
                botao.classList.remove('botao-ocupado');
                botao.textContent = texto;
            });
            atualizarEstado();
        }
    }

    // ---------- Tela ----------

    let sumir = null;

    // O aviso flutua no rodapé, para não empurrar a página. O de sucesso some sozinho; o de erro fica.
    function mostrarMensagem(texto, erro = false, id = 'planoMensagem') {
        if (id === 'planoMensagem') {
            clearTimeout(sumir);
            if (texto && !erro) sumir = setTimeout(() => { el(id).hidden = true; }, 5000);
        }
        el(id).textContent = texto;
        el(id).hidden = !texto;
        el(id).className = `mensagem ${erro ? 'mensagem-erro' : ''}`;
    }

    function criar(tag, classe, texto) {
        const no = document.createElement(tag);
        no.className = classe;
        if (texto !== undefined) no.textContent = texto;
        return no;
    }

    function botao(texto, aoClicar, classe = 'botao') {
        const no = criar('button', classe, texto);
        no.type = 'button';
        no.addEventListener('click', aoClicar);
        return no;
    }

    const apelidoDe = (plano) => titulares.find((titular) => titular.id === plano.titular_id)?.apelido ?? '';
    const alterado = () => atual !== null && JSON.stringify(lerEntrada()) !== gravado;
    // Durante uma gravação não se troca de tela, para o resultado não cair no plano errado.
    const podeSair = async () => !ocupado && (!alterado()
        || await confirmar('Sair sem salvar?', 'Há alterações não salvas neste plano. Elas serão descartadas.', 'Sair e descartar'));

    // Pergunta na própria página. Esc e Cancelar respondem não.
    function confirmar(titulo, texto, acao, classe = 'botao-principal') {
        const dialogo = el('dialogoConfirma');
        if (dialogo.open) return Promise.resolve(false);
        el('confirmaTitulo').textContent = titulo;
        el('confirmaTexto').textContent = texto;
        el('confirmaSim').textContent = acao;
        el('confirmaSim').className = `botao ${classe}`;
        dialogo.returnValue = '';
        dialogo.showModal();
        return new Promise((resolver) => {
            dialogo.addEventListener('close', () => resolver(dialogo.returnValue === 'sim'), { once: true });
        });
    }

    function desenhar() {
        document.body.classList.toggle('vendo-lista', naLista);
        document.body.classList.toggle('com-plano', atual !== null);
        document.body.classList.toggle('plano-fechado', Boolean(atual?.fechamento));
        el('abaRapido').setAttribute('aria-pressed', String(!naLista && !atual));
        el('abaPlanos').setAttribute('aria-pressed', String(naLista || atual !== null));
        el('btnSalvarComoPlano').hidden = naLista || atual !== null;
        if (!atual) el('btnSalvarFixo').textContent = 'Salvar como plano';
        el('btnSalvarFixo').hidden = Boolean(atual?.fechamento);
        el('btnSalvarFixo').disabled = false;
        el('topoLista').hidden = !naLista;
        el('barraPlano').hidden = naLista || atual === null;
        el('listaPlanos').hidden = !naLista;
        if (naLista) desenharLista();
        desenharRepetidas();
        if (atual) desenharBarra();
    }

    function desenharBarra() {
        el('planoTitulo').textContent = `${apelidoDe(atual)} · ${atual.ano}`;
        pintarAvatar(el('planoAvatar'), titulares.find((titular) => titular.id === atual.titular_id));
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
        const textos = avisos.map(({ nome, ano, titular, dependenteEm }) => {
            const onde = dependenteEm.map((dono) => `${dono} · ${ano}`).join(' e ');
            return `${nome} ${titular ? `é titular do plano ${nome} · ${ano} e também ` : ''}é dependente em ${onde}.`;
        });
        const caixa = criar('div', '');
        caixa.append(...[...textos, 'Cada pessoa só pode constar em uma declaração por ano. Se forem pessoas diferentes, mude um dos apelidos.']
            .map((texto) => criar('p', '', texto)));
        el('avisoRepetidas').replaceChildren(caixa);
    }

    const botoesSalvar = () => [el('btnSalvarPlano'), el('btnSalvarFixo')];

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
        el('planoEstado').className = `estado ${mudou ? 'estado-pendente' : ''}`;
        if (ocupado) return;
        botoesSalvar().forEach((botao) => {
            botao.disabled = !mudou;
            botao.textContent = mudou ? 'Salvar' : 'Salvo';
        });
    }

    // Cada titular fica com a mesma cor na lista e no plano
    const CORES = ['var(--salario)', 'var(--pgbl)', 'var(--doacoes)', 'var(--amarelo)', 'var(--familia)'];
    function pintarAvatar(no, titular) {
        no.textContent = [...titular.apelido.trim()][0].toUpperCase();
        no.style.setProperty('--cor', CORES[titulares.indexOf(titular) % CORES.length]);
        return no;
    }

    // O que a lista mostra de um plano: situação, resultado e o próximo passo
    function resumoDoPlano({ ano, entrada, fechamento }) {
        const regras = fechamento?.regras ?? Calculo.regrasDoAno(ano);
        const { renda, pgbl, acerto } = fechamento?.resultado ?? Calculo.calcular(entrada, regras);
        const declarar = entrada.modo === 'declarar';
        const passo = fechamento ? `Fechado em ${new Date(fechamento.em).toLocaleDateString('pt-BR')}`
            : renda.tributavel === 0 ? 'Preencha a renda'
                : declarar ? 'Entregar a declaração e fechar o plano'
                    : pgbl.reduzImposto && pgbl.falta > 0.005 ? `Aportar ${formatBRL(pgbl.falta)} até 31/12`
                        : 'Nenhum aporte a fazer';
        return {
            rotulo: rotuloDoAcerto(acerto, entrada.modo),
            valor: formatBRL(Math.abs(acerto)),
            passo: regras.provisorias && !fechamento ? `Provisório · ${passo}` : passo,
            situacao: fechamento ? 'Fechado' : declarar ? 'Declarando' : 'Planejando',
            cor: fechamento ? 'var(--doacoes)' : declarar ? 'var(--salario)' : 'var(--amarelo)'
        };
    }

    function linhaDoPlano(plano) {
        const { rotulo, valor, passo, situacao, cor } = resumoDoPlano(plano);
        const linha = botao('', () => abrir(plano), 'plano-linha');
        linha.style.setProperty('--cor', cor);
        linha.append(
            criar('span', 'plano-ano', plano.ano), criar('span', 'plano-situacao', situacao),
            criar('span', 'plano-rotulo', rotulo), criar('span', 'plano-valor valor', valor),
            criar('span', 'plano-passo', passo)
        );
        return linha;
    }

    function desenharLista() {
        el('listaTitulares').replaceChildren(...titulares.map((titular) => {
            const dele = planos.filter((plano) => plano.titular_id === titular.id);
            const cartao = criar('section', 'cartao');
            const topo = criar('div', 'titular-topo');
            const avatar = pintarAvatar(criar('span', 'avatar'), titular);
            avatar.setAttribute('aria-hidden', 'true');
            topo.append(avatar, criar('h2', '', titular.apelido),
                botao('Excluir titular', (evento) => excluirTitular(titular, dele.length, evento.currentTarget), 'botao botao-perigo'));
            cartao.append(topo, ...dele.map(linhaDoPlano));
            if (dele.length === 0) cartao.append(criar('p', 'nota', 'Nenhum plano.'));
            return cartao;
        }));
        if (titulares.length === 0 && carregado) {
            el('listaTitulares').append(criar('p', 'vazio', 'Você ainda não tem planos. Crie um para cada pessoa cuja declaração você acompanha.'));
        }
    }

    const planoSeguinte = () => planos.find((plano) => plano.titular_id === atual.titular_id && plano.ano === atual.ano + 1);
    const ultimoAno = () => Math.max(new Date().getFullYear(), PRIMEIRO_ANO) + 1;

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

    async function abrir(plano) {
        if (!(await podeSair())) return;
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

    async function irParaRapido() {
        if (!(await podeSair())) return;
        if (atual) fecharTela();
        naLista = false;
        mostrarMensagem('');
        desenhar();
    }

    async function irParaLista() {
        if (naLista || !(await podeSair())) return;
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

    async function irParaAnoSeguinte() {
        const seguinte = planoSeguinte();
        if (seguinte) return abrir(seguinte);
        if (!(await podeSair())) return;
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
        }, { saida: 'dialogoErro', botoes: [el('dialogoCriar')], andamento: 'Criando…' });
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
            mostrarMensagem(`Salvo às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.`);
        }, { botoes: botoesSalvar(), andamento: 'Salvando…' });
    }

    async function fecharPlano() {
        if (!(await confirmar('Fechar o plano?', 'Ele guarda os valores, o resultado e as regras de hoje e passa a ser só leitura. Você pode reabrir para retificar.', 'Fechar plano'))) return;
        tentar(async () => {
            const entrada = lerEntrada();
            const regras = Calculo.regrasDoAno(atual.ano);
            await gravar({ entrada, fechamento: { em: new Date().toISOString(), regras, resultado: Calculo.calcular(entrada, regras) } });
            mostrarNaTela(atual);
            mostrarMensagem('Plano fechado.');
        }, { botoes: [el('btnFecharPlano')], andamento: 'Fechando…' });
    }

    async function reabrirPlano() {
        if (!(await confirmar('Reabrir o plano?', 'O resultado guardado no fechamento é descartado e volta a ser calculado com as regras atuais.', 'Reabrir'))) return;
        tentar(async () => {
            await gravar({ fechamento: null });
            mostrarNaTela(atual);
            mostrarMensagem('Plano reaberto.');
        }, { botoes: [el('btnReabrirPlano')], andamento: 'Reabrindo…' });
    }

    async function excluirPlano() {
        if (!(await confirmar(`Excluir ${el('planoTitulo').textContent}?`, 'Não dá para desfazer.', 'Excluir', 'botao-apagar'))) return;
        tentar(async () => {
            await executar(db.from('sir_planos').delete().eq('id', atual.id));
            planos = planos.filter((plano) => plano.id !== atual.id);
            fecharTela();
            naLista = true;
            desenhar();
            mostrarMensagem('Plano excluído.');
        }, { botoes: [el('btnExcluirPlano')], andamento: 'Excluindo…' });
    }

    async function excluirTitular(titular, quantidade, botao) {
        const planosDela = quantidade === 0 ? '' : ` e ${quantidade} ${quantidade === 1 ? 'plano' : 'planos'}`;
        if (!(await confirmar(`Excluir ${titular.apelido}${planosDela}?`, 'Não dá para desfazer.', 'Excluir', 'botao-apagar'))) return;
        tentar(async () => {
            await executar(db.from('sir_titulares').delete().eq('id', titular.id));
            titulares = titulares.filter((item) => item !== titular);
            planos = planos.filter((plano) => plano.titular_id !== titular.id);
            desenhar();
            mostrarMensagem('Titular excluído.');
        }, { botoes: [botao], andamento: 'Excluindo…' });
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
        el('btnSalvarFixo').addEventListener('click', () => (atual ? salvar() : abrirDialogo('Salvar como plano', lerEntrada)));
        el('btnVoltarPlanos').addEventListener('click', irParaLista);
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

        el('areaPlanos').hidden = el('abasPlanos').hidden = false;
        desenhar();
        await tentar(carregar);
        desenhar();
    }

    window.addEventListener('load', iniciar);
})();
