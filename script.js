
// ======================================
// INTERMATCH - PÁGINA INICIAL
// INTEGRAÇÃO COM SUPABASE
// ======================================

const supabaseClient = window.supabaseClient;

let instituicoes = [];


// ======================================
// ELEMENTOS HTML
// ======================================

const searchInput = document.getElementById("searchInput");
const destinationFilter = document.getElementById("destinationFilter");
const courseFilter = document.getElementById("courseFilter");

const institutionsGrid = document.getElementById("institutionsGrid");
const resultsCount = document.getElementById("resultsCount");
const noResults = document.getElementById("noResults");

const loadingMessage = document.getElementById("loadingMessage");
const errorMessage = document.getElementById("errorMessage");


// ======================================
// INICIALIZAÇÃO
// ======================================

document.addEventListener("DOMContentLoaded", inicializarPagina);

async function inicializarPagina() {

    configurarMenu();

    if (!supabaseClient) {

        mostrarErro(
            "Não foi possível conectar ao Supabase. Confira o arquivo de configuração."
        );

        return;

    }

    searchInput.addEventListener("input", filtrarInstituicoes);
    destinationFilter.addEventListener("change", filtrarInstituicoes);
    courseFilter.addEventListener("change", filtrarInstituicoes);

    await carregarInstituicoes();

}


// ======================================
// BUSCAR INSTITUIÇÕES
// ======================================

async function carregarInstituicoes() {

    loadingMessage.hidden = false;
    errorMessage.hidden = true;

    try {

        const { data, error } = await supabaseClient
            .from("instituicoes_resumo")
            .select(`
                id,
                nome,
                logo,
                descricao,
                fundacao,
                perfil,
                destinos,
                cursos,
                palavras_chave
            `)
            .order("nome", { ascending: true });

        if (error) throw error;

        instituicoes = (data || []).map(item => ({

            ...item,

            destinos: Array.isArray(item.destinos)
                ? item.destinos
                : [],

            cursos: Array.isArray(item.cursos)
                ? item.cursos
                : [],

            palavras_chave: Array.isArray(item.palavras_chave)
                ? item.palavras_chave
                : []

        }));

        carregarFiltros();

        exibirInstituicoes(instituicoes);

        loadingMessage.hidden = true;

    } catch (erro) {

        console.error("Erro ao carregar instituições:", erro);

        loadingMessage.hidden = true;

        mostrarErro(
            "Não foi possível carregar as instituições. Verifique as permissões e a conexão com o Supabase."
        );

    }

}


// ======================================
// NORMALIZAR TEXTO
// ======================================

function normalizar(texto) {

    return String(texto || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();

}


// ======================================
// ESCAPAR HTML
// ======================================

function escapeHTML(texto) {

    return String(texto ?? "").replace(/[&<>"']/g, caractere => ({

        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"

    })[caractere]);

}


// ======================================
// CARREGAR FILTROS
// ======================================

function carregarFiltros() {

    const destinos = [
        ...new Set(instituicoes.flatMap(item => item.destinos))
    ].sort();

    const cursos = [
        ...new Set(instituicoes.flatMap(item => item.cursos))
    ].sort();

    destinationFilter.innerHTML =
        '<option value="">Todos os destinos</option>';

    courseFilter.innerHTML =
        '<option value="">Todos os cursos</option>';

    destinos.forEach(destino => {

        const option = document.createElement("option");

        option.value = destino;
        option.textContent = destino;

        destinationFilter.appendChild(option);

    });

    cursos.forEach(curso => {

        const option = document.createElement("option");

        option.value = curso;
        option.textContent = curso;

        courseFilter.appendChild(option);

    });

}


// ======================================
// EXIBIR INSTITUIÇÕES
// ======================================

function exibirInstituicoes(lista) {

    institutionsGrid.innerHTML = "";

    resultsCount.textContent =
        `${lista.length} instituições encontradas`;

    noResults.hidden = lista.length !== 0;

    lista.forEach(instituicao => {

        const card = document.createElement("article");

        card.className = "institution-card";

        const logo = instituicao.logo
            ? `<img src="${escapeHTML(instituicao.logo)}"
                    alt="Logo ${escapeHTML(instituicao.nome)}">`
            : escapeHTML(
                instituicao.nome.substring(0, 2).toUpperCase()
            );

        const destinos = instituicao.destinos
            .map(escapeHTML)
            .join(", ");

        const cursos = instituicao.cursos
            .map(curso => `
                <span class="tag">${escapeHTML(curso)}</span>
            `)
            .join("");

        card.innerHTML = `

            <div class="card-top">

                <div class="institution-logo">
                    ${logo}
                </div>

                <div class="institution-info">

                    <h3>${escapeHTML(instituicao.nome)}</h3>

                </div>

            </div>

            <p class="card-description">

                Destinos disponíveis:

                ${destinos || "Não informado"}

            </p>

            <div class="card-tags">

                ${cursos || "Cursos não cadastrados"}

            </div>

            <a
                href="instituicao.html?id=${encodeURIComponent(instituicao.id)}"
                class="card-button"
            >
                Ver instituição
            </a>

        `;

        institutionsGrid.appendChild(card);

    });

}


// ======================================
// FILTRAR INSTITUIÇÕES
// ======================================

function filtrarInstituicoes() {

    const pesquisa = normalizar(searchInput.value);

    const destinoSelecionado = destinationFilter.value;

    const cursoSelecionado = courseFilter.value;

    const resultado = instituicoes.filter(item => {

        const camposPesquisa = [

            item.nome,

            item.descricao,

            item.perfil,

            ...item.destinos,

            ...item.cursos,

            ...item.palavras_chave

        ].map(normalizar);

        const correspondePesquisa =
            !pesquisa ||
            camposPesquisa.some(campo => campo.includes(pesquisa));

        const correspondeDestino =
            !destinoSelecionado ||
            item.destinos.includes(destinoSelecionado);

        const correspondeCurso =
            !cursoSelecionado ||
            item.cursos.includes(cursoSelecionado);

        return (
            correspondePesquisa &&
            correspondeDestino &&
            correspondeCurso
        );

    });

    exibirInstituicoes(resultado);

}


// ======================================
// MENU RESPONSIVO
// ======================================

function configurarMenu() {

    const menuToggle = document.getElementById("menuToggle");

    const nav = document.getElementById("nav");

    if (!menuToggle || !nav) return;

    menuToggle.addEventListener("click", () => {

        const aberto = nav.classList.toggle("active");

        menuToggle.setAttribute("aria-expanded", String(aberto));

    });

    nav.querySelectorAll("a").forEach(link => {

        link.addEventListener("click", () => {

            nav.classList.remove("active");

            menuToggle.setAttribute("aria-expanded", "false");

        });

    });

}


// ======================================
// MENSAGEM DE ERRO
// ======================================

function mostrarErro(mensagem) {

    errorMessage.textContent = mensagem;

    errorMessage.hidden = false;

    resultsCount.textContent = "Erro ao carregar instituições";

    institutionsGrid.innerHTML = "";

}
