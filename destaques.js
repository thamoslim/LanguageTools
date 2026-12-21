// ======================================
// INTERMATCH - PÁGINA DE DESTAQUES
// ======================================

const supabaseClient = window.supabaseClient;


// ======================================
// MENU MOBILE
// ======================================

const menuToggle = document.getElementById("menuToggle");
const nav = document.getElementById("nav");

if (menuToggle && nav) {

    menuToggle.addEventListener("click", () => {

        const menuAberto = nav.classList.toggle("active");

        menuToggle.setAttribute(
            "aria-expanded",
            String(menuAberto)
        );

        menuToggle.setAttribute(
            "aria-label",
            menuAberto ? "Fechar menu" : "Abrir menu"
        );

    });

}


// ======================================
// ELEMENTOS DA PÁGINA
// ======================================

const promocoesGrid = document.getElementById("promocoesGrid");
const promocoesLoading = document.getElementById("promocoesLoading");
const promocoesError = document.getElementById("promocoesError");
const promocoesEmpty = document.getElementById("promocoesEmpty");

const recadosList = document.getElementById("recadosList");
const recadosLoading = document.getElementById("recadosLoading");
const recadosError = document.getElementById("recadosError");
const recadosEmpty = document.getElementById("recadosEmpty");


// ======================================
// DATA ATUAL NO FUSO LOCAL
// ======================================

function obterDataLocalISO() {

    const agora = new Date();

    const ano = agora.getFullYear();
    const mes = String(agora.getMonth() + 1).padStart(2, "0");
    const dia = String(agora.getDate()).padStart(2, "0");

    return `${ano}-${mes}-${dia}`;

}


// ======================================
// FORMATAÇÃO DE DATA
// ======================================

function formatarData(data) {

    if (!data) {
        return "";
    }

    const [ano, mes, dia] = data.split("-");

    const dataFormatada = new Date(
        Number(ano),
        Number(mes) - 1,
        Number(dia)
    );

    return dataFormatada.toLocaleDateString("pt-BR");

}


function obterDia(data) {

    if (!data) {
        return "";
    }

    const [ano, mes, dia] = data.split("-");

    return dia;

}


function obterMes(data) {

    if (!data) {
        return "";
    }

    const [ano, mes, dia] = data.split("-");

    const dataFormatada = new Date(
        Number(ano),
        Number(mes) - 1,
        Number(dia)
    );

    return dataFormatada
        .toLocaleDateString("pt-BR", { month: "short" })
        .replace(".", "");

}


// ======================================
// PROTEÇÃO DE TEXTO HTML
// ======================================

function escaparHTML(valor) {

    return String(valor ?? "").replace(/[&<>"']/g, caractere => {

        const caracteres = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return caracteres[caractere];

    });

}


// ======================================
// VALIDAÇÃO DE URL DE IMAGEM
// ======================================

function obterURLImagem(url) {

    if (!url || typeof url !== "string") {
        return "";
    }

    try {

        const urlValidada = new URL(url, window.location.href);

        if (
            urlValidada.protocol === "https:" ||
            urlValidada.protocol === "http:"
        ) {
            return urlValidada.href;
        }

    } catch (erro) {

        return "";

    }

    return "";

}


// ======================================
// INICIAIS DA INSTITUIÇÃO
// ======================================

function obterIniciais(nome) {

    if (!nome) {
        return "?";
    }

    return nome
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(palavra => palavra.charAt(0))
        .join("")
        .toUpperCase();

}


// ======================================
// CARREGAR PROMOÇÕES
// ======================================

async function carregarPromocoes() {

    promocoesLoading.hidden = false;
    promocoesError.hidden = true;
    promocoesEmpty.hidden = true;

    promocoesGrid.innerHTML = "";

    const hoje = obterDataLocalISO();

    try {

        const { data, error } = await supabaseClient
            .from("promocoes")
            .select(`
                id,
                titulo,
                instituicao_id,
                data_inicio,
                data_fim,
                descricao,
                instituicoes (
                    id,
                    nome,
                    logo
                )
            `)
            .lte("data_inicio", hoje)
            .gte("data_fim", hoje)
            .order("data_fim", { ascending: true });

        if (error) {
            throw error;
        }

        promocoesLoading.hidden = true;

        if (!data || data.length === 0) {

            promocoesEmpty.hidden = false;
            return;

        }

        data.forEach(promocao => {

            const instituicao = Array.isArray(promocao.instituicoes)
                ? promocao.instituicoes[0]
                : promocao.instituicoes;

            const nomeInstituicao = instituicao?.nome || "Instituição";

            const logo = obterURLImagem(instituicao?.logo);

            const iniciais = obterIniciais(nomeInstituicao);

            const card = document.createElement("a");

card.className = "promotion-card";
card.href = `instituicao.html?id=${encodeURIComponent(promocao.instituicao_id)}`;
card.setAttribute(
    "aria-label",
    `Ver detalhes da instituição ${nomeInstituicao}`
);

            const logoHTML = logo
                ? `
                    <img
                        src="${escaparHTML(logo)}"
                        alt="Logo ${escaparHTML(nomeInstituicao)}"
                    >
                `
                : `
                    <span class="promotion-logo-fallback">
                        ${escaparHTML(iniciais)}
                    </span>
                `;

            card.innerHTML = `

                <div class="promotion-top">

                    <div class="promotion-logo">
                        ${logoHTML}
                    </div>

                    <div>

                        <p class="promotion-institution">
                            ${escaparHTML(nomeInstituicao)}
                        </p>

                        <h3 class="promotion-title">
                            ${escaparHTML(promocao.titulo)}
                        </h3>

                    </div>

                </div>

                <p class="promotion-description">
                    ${escaparHTML(promocao.descricao)}
                </p>

                <div class="promotion-period">

                    <span>Válida até</span>

                    <strong>
                        ${escaparHTML(formatarData(promocao.data_fim))}
                    </strong>

                </div>

            `;

            promocoesGrid.appendChild(card);

        });

        // Fallback para logos que não carregarem.
        promocoesGrid.querySelectorAll(".promotion-logo img").forEach(imagem => {

            imagem.addEventListener("error", () => {

                const logoContainer = imagem.parentElement;

                const nome = imagem.alt.replace("Logo ", "");

                logoContainer.innerHTML = `
                    <span class="promotion-logo-fallback">
                        ${escaparHTML(obterIniciais(nome))}
                    </span>
                `;

            }, { once: true });

        });

    } catch (erro) {

        console.error("Erro ao carregar promoções:", erro);

        promocoesLoading.hidden = true;

        promocoesError.textContent =
            "Não foi possível carregar as promoções. Tente novamente mais tarde.";

        promocoesError.hidden = false;

    }

}


// ======================================
// CARREGAR RECADOS
// ======================================

async function carregarRecados() {

    recadosLoading.hidden = false;
    recadosError.hidden = true;
    recadosEmpty.hidden = true;

    recadosList.innerHTML = "";

    const hoje = obterDataLocalISO();

    try {

        const { data, error } = await supabaseClient
            .from("recados")
            .select(`
                id,
                titulo,
                data_publicacao,
                texto,
                created_at
            `)
            .lte("data_publicacao", hoje)
            .order("data_publicacao", { ascending: false })
            .order("created_at", { ascending: false });

        if (error) {
            throw error;
        }

        recadosLoading.hidden = true;

        if (!data || data.length === 0) {

            recadosEmpty.hidden = false;
            return;

        }

        data.forEach(recado => {

            const card = document.createElement("article");

            card.className = "announcement-card";

            card.innerHTML = `

                <div class="announcement-date">

                    <span class="announcement-day">
                        ${escaparHTML(obterDia(recado.data_publicacao))}
                    </span>

                    <span class="announcement-month">
                        ${escaparHTML(obterMes(recado.data_publicacao))}
                    </span>

                </div>

                <div class="announcement-content">

                    <h3 class="announcement-title">
                        ${escaparHTML(recado.titulo)}
                    </h3>

                    <p class="announcement-text">
                        ${escaparHTML(recado.texto)}
                    </p>

                    <span class="announcement-full-date">
                        Publicado em
                        ${escaparHTML(formatarData(recado.data_publicacao))}
                    </span>

                </div>

            `;

            recadosList.appendChild(card);

        });

    } catch (erro) {

        console.error("Erro ao carregar recados:", erro);

        recadosLoading.hidden = true;

        recadosError.textContent =
            "Não foi possível carregar os recados. Tente novamente mais tarde.";

        recadosError.hidden = false;

    }

}


// ======================================
// INICIALIZAÇÃO
// ======================================

async function inicializarDestaques() {

    if (!supabaseClient) {

        console.error("Conexão com Supabase não encontrada.");

        promocoesLoading.hidden = true;
        recadosLoading.hidden = true;

        promocoesError.textContent =
            "Não foi possível conectar ao banco de dados.";

        recadosError.textContent =
            "Não foi possível conectar ao banco de dados.";

        promocoesError.hidden = false;
        recadosError.hidden = false;

        return;

    }

    await Promise.all([
        carregarPromocoes(),
        carregarRecados()
    ]);

}


inicializarDestaques();