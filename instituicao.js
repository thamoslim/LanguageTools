
// ======================================
// INTERMATCH - PÁGINA DA INSTITUIÇÃO
// SEM AUTENTICAÇÃO
// ======================================

const supabaseClient = window.supabaseClient;

const parametros = new URLSearchParams(window.location.search);
const instituicaoId = parametros.get("id");

let instituicao = null;
let lojas = [];
let avaliacoes = [];

const elemento = id => document.getElementById(id);


// ======================================
// ELEMENTOS HTML
// ======================================

const institutionName = elemento("institutionName");
const institutionLogo = elemento("institutionLogo");
const institutionAbout = elemento("institutionAbout");
const institutionProfile = elemento("institutionProfile");
const institutionYear = elemento("institutionYear");

const countryList = elemento("countryList");
const courseList = elemento("courseList");

const storeSelect = elemento("storeSelect");
const reviewerName = elemento("reviewerName");

const reviewForm = elemento("reviewForm");
const reviewRating = elemento("reviewRating");
const reviewComment = elemento("reviewComment");

const reviewsList = elemento("reviewsList");

const reviewFormContainer = elemento("reviewFormContainer");
const formMessage = elemento("formMessage");

const openReviewButton = elemento("openReviewButton");
const closeReviewButton = elemento("closeReviewButton");
const cancelReviewButton = elemento("cancelReviewButton");

const submitReviewButton = elemento("submitReviewButton");

const stars = document.querySelectorAll("#starRating button");


// ======================================
// INICIALIZAÇÃO
// ======================================

document.addEventListener("DOMContentLoaded", inicializarPagina);

async function inicializarPagina() {

    configurarMenu();
    configurarEventos();

    if (!supabaseClient) {
        mostrarErro("Não foi possível conectar ao Supabase.");
        return;
    }

    if (!instituicaoId || !/^\d+$/.test(instituicaoId)) {
        mostrarErro("Nenhuma instituição válida foi selecionada.");
        return;
    }

    try {

        await carregarInstituicao();

        if (!instituicao) return;

        await Promise.all([
            carregarLojas(),
            carregarDocumentos(),
            carregarLinksUteis(),
            carregarAvaliacoes()
        ]);

    } catch (erro) {

        console.error("Erro ao carregar página:", erro);

        mostrarErro(
            "Não foi possível carregar os dados. Verifique as permissões e as tabelas do Supabase."
        );

    }

}


// ======================================
// CARREGAR INSTITUIÇÃO
// ======================================

async function carregarInstituicao() {

    const { data, error } = await supabaseClient
        .from("instituicoes")
        .select(`
            id,
            nome,
            logo,
            descricao,
            sobre,
            fundacao,
            perfil,
            destinos,
            cursos,
            palavras_chave,
            site
        `)
        .eq("id", instituicaoId)
        .maybeSingle();

    if (error) throw error;

    if (!data) {
        mostrarErro("Instituição não encontrada.");
        return;
    }

    instituicao = data;

    document.title = `${instituicao.nome} | InterMatch`;

    institutionName.textContent = instituicao.nome;

    institutionAbout.textContent =
        instituicao.sobre ||
        instituicao.descricao ||
        "Informações não cadastradas.";

    institutionProfile.textContent =
        instituicao.perfil || "Perfil não informado.";

    // Fundação abaixo do nome da instituição
    institutionYear.textContent =
        instituicao.fundacao
            ? `Fundada em ${instituicao.fundacao}`
            : "Ano de fundação não informado.";

    carregarLogo();
    carregarPaises();
    carregarCursos();
    

}


// ======================================
// CARREGAR LOGO
// ======================================

function carregarLogo() {

    institutionLogo.innerHTML = "";

    if (instituicao.logo) {

        const imagem = document.createElement("img");

        imagem.src = instituicao.logo;
        imagem.alt = `Logo ${instituicao.nome}`;

        imagem.onerror = () => {

            institutionLogo.textContent =
                instituicao.nome.substring(0, 2).toUpperCase();

        };

        institutionLogo.appendChild(imagem);

    } else {

        institutionLogo.textContent =
            instituicao.nome.substring(0, 2).toUpperCase();

    }

}


// ======================================
// CARREGAR SITE OFICIAL
// ======================================

function carregarSite() {

    const container = elemento("institutionSiteContainer");

    if (!container) return;

    container.innerHTML = "";

    if (!instituicao.site) {
        container.hidden = true;
        return;
    }

    try {

        const url = new URL(instituicao.site);

        if (!["http:", "https:"].includes(url.protocol)) {
            throw new Error("URL inválida");
        }

        const link = document.createElement("a");

        link.href = url.href;
        link.textContent = "Acessar site oficial";
        link.target = "_blank";
        link.rel = "noopener noreferrer";

        container.appendChild(link);
        container.hidden = false;

    } catch (erro) {

        console.warn("Site oficial inválido:", erro);

        container.hidden = true;

    }

}


// ======================================
// CARREGAR DESTINOS
// ======================================

function carregarPaises() {

    countryList.innerHTML = "";

    const paises = Array.isArray(instituicao.destinos)
        ? instituicao.destinos
        : [];

    paises.forEach(nomePais => {

        const tag = document.createElement("span");

        tag.className = "country-tag";
        tag.textContent = nomePais;

        countryList.appendChild(tag);

    });

    if (paises.length === 0) {
        countryList.textContent = "Nenhum destino cadastrado.";
    }

}


// ======================================
// CARREGAR CURSOS
// ======================================

function carregarCursos() {

    courseList.innerHTML = "";

    const cursos = Array.isArray(instituicao.cursos)
        ? instituicao.cursos
        : [];

    cursos.forEach(nomeCurso => {

        const curso = document.createElement("div");

        curso.className = "course-item";
        curso.textContent = nomeCurso;

        courseList.appendChild(curso);

    });

    if (cursos.length === 0) {
        courseList.textContent = "Nenhum curso cadastrado.";
    }

}


// ======================================
// CARREGAR LOJAS DISPONÍVEIS
// ======================================

async function carregarLojas() {

    const { data, error } = await supabaseClient
        .from("lojas")
        .select("id, nome, uf, porta_aberta")
        .eq("porta_aberta", true)
        .order("nome", { ascending: true });

    if (error) throw error;

    lojas = data || [];

    storeSelect.innerHTML = "";

    const opcaoInicial = document.createElement("option");

    opcaoInicial.value = "";
    opcaoInicial.textContent = "Selecione uma unidade";

    storeSelect.appendChild(opcaoInicial);

    lojas.forEach(loja => {

        const option = document.createElement("option");

        option.value = loja.id;
        option.textContent = `${loja.nome} - ${loja.uf}`;

        storeSelect.appendChild(option);

    });

    storeSelect.disabled = lojas.length === 0;

    if (lojas.length === 0) {

        mostrarMensagem(
            "Não existem unidades disponíveis para avaliação.",
            true
        );

    }

}


// ======================================
// CARREGAR DOCUMENTOS
// ======================================

async function carregarDocumentos() {

    const documentsList = elemento("documentsList");

    const { data, error } = await supabaseClient
        .from("documentos")
        .select("id, nome, descricao")
        .eq("instituicao_id", instituicaoId)
        .order("nome", { ascending: true });

    if (error) throw error;

    documentsList.innerHTML = "";

    if (!data || data.length === 0) {

        documentsList.textContent = "Nenhum documento cadastrado.";

        return;

    }

    data.forEach(documento => {

        const item = document.createElement("div");

        item.className = "document-item";

        const nome = document.createElement("strong");

        nome.className = "document-name";
        nome.textContent = documento.nome;

        const descricao = document.createElement("p");

        descricao.className = "document-description";
        descricao.textContent =
            documento.descricao || "Descrição não informada.";

        item.appendChild(nome);
        item.appendChild(descricao);

        documentsList.appendChild(item);

    });

}


// ======================================
// CARREGAR LINKS ÚTEIS
// ======================================

async function carregarLinksUteis() {

    const usefulLinks = elemento("usefulLinks");

    const { data, error } = await supabaseClient
        .from("links_uteis")
        .select("id, nome, url")
        .eq("instituicao_id", instituicaoId)
        .order("nome", { ascending: true });

    if (error) throw error;

    usefulLinks.innerHTML = "";

    if (!data || data.length === 0) {

        usefulLinks.textContent = "Nenhum link cadastrado.";

        return;

    }

    data.forEach(link => {

        const item = document.createElement("div");

        item.className = "useful-link-item";

        const ancora = document.createElement("a");

        ancora.textContent = link.nome;

        try {

            const url = new URL(link.url);

            if (!["http:", "https:"].includes(url.protocol)) {
                throw new Error("URL inválida");
            }

            ancora.href = url.href;
            ancora.target = "_blank";
            ancora.rel = "noopener noreferrer";

        } catch {

            ancora.textContent += " (link inválido)";

        }

        item.appendChild(ancora);

        usefulLinks.appendChild(item);

    });

}


// ======================================
// CARREGAR AVALIAÇÕES
// ======================================

async function carregarAvaliacoes() {

    const { data, error } = await supabaseClient
        .from("avaliacoes")
        .select(`
            id,
            nome_avaliador,
            nota,
            comentario,
            created_at,
            lojas (
                nome,
                uf
            )
        `)
        .eq("instituicao_id", instituicaoId)
        .order("created_at", { ascending: false });

    if (error) throw error;

    avaliacoes = data || [];

    exibirAvaliacoes();

}


// ======================================
// EXIBIR AVALIAÇÕES
// ======================================

function exibirAvaliacoes() {

    reviewsList.innerHTML = "";

    if (avaliacoes.length === 0) {

        reviewsList.textContent =
            "Esta instituição ainda não possui avaliações.";

        return;

    }

    avaliacoes.forEach(item => {

        const review = document.createElement("article");

        review.className = "review-item";

        const topo = document.createElement("div");

        topo.className = "review-top";

        const informacoes = document.createElement("div");

        // Nome de quem avaliou
        const nome = document.createElement("div");

        nome.className = "review-author";

        nome.textContent =
            item.nome_avaliador || "Visitante";

        // Unidade
        const loja = document.createElement("div");

        loja.className = "review-store";

        loja.textContent = item.lojas
            ? `${item.lojas.nome} - ${item.lojas.uf}`
            : "Unidade não informada";

        // Estrelas
        const estrelas = document.createElement("div");

        estrelas.className = "review-stars";

        const nota = Math.min(5, Math.max(0, Number(item.nota) || 0));

        estrelas.textContent =
            "★".repeat(nota) + "☆".repeat(5 - nota);

        informacoes.appendChild(nome);
        informacoes.appendChild(loja);
        informacoes.appendChild(estrelas);

        // Data
        const data = document.createElement("span");

        data.className = "review-date";

        data.textContent = item.created_at
            ? new Date(item.created_at).toLocaleDateString("pt-BR")
            : "";

        topo.appendChild(informacoes);
        topo.appendChild(data);

        // Comentário
        const comentario = document.createElement("p");

        comentario.className = "review-text";
        comentario.textContent = item.comentario;

        review.appendChild(topo);
        review.appendChild(comentario);

        reviewsList.appendChild(review);

    });

}


// ======================================
// ABRIR FORMULÁRIO
// ======================================

function abrirFormulario() {

    reviewFormContainer.hidden = false;

    formMessage.textContent = "";
    formMessage.className = "form-message";

    reviewFormContainer.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

}


// ======================================
// FECHAR FORMULÁRIO
// ======================================

function fecharFormulario() {

    reviewFormContainer.hidden = true;

    reviewForm.reset();

    reviewRating.value = "";

    atualizarEstrelas(0);

    elemento("ratingMessage").textContent =
        "Selecione de 1 a 5 estrelas.";

    formMessage.textContent = "";
    formMessage.className = "form-message";

}


// ======================================
// CONFIGURAR EVENTOS
// ======================================

function configurarEventos() {

    openReviewButton.addEventListener("click", abrirFormulario);

    closeReviewButton.addEventListener("click", fecharFormulario);

    cancelReviewButton.addEventListener("click", fecharFormulario);

    configurarEstrelas();

    reviewForm.addEventListener("submit", enviarAvaliacao);

}


// ======================================
// ESTRELAS
// ======================================

function atualizarEstrelas(nota) {

    stars.forEach(star => {

        const valor = Number(star.dataset.rating);

        star.classList.toggle("active", valor <= nota);

        star.setAttribute(
            "aria-pressed",
            valor === nota ? "true" : "false"
        );

    });

}


function configurarEstrelas() {

    stars.forEach(star => {

        star.addEventListener("click", () => {

            const nota = Number(star.dataset.rating);

            reviewRating.value = nota;

            atualizarEstrelas(nota);

            elemento("ratingMessage").textContent =
                `${nota} de 5 estrelas selecionadas.`;

        });

    });

}


// ======================================
// ENVIAR AVALIAÇÃO
// ======================================

async function enviarAvaliacao(event) {

    event.preventDefault();

    const nome = reviewerName.value.trim();

    const lojaId = storeSelect.value;

    const nota = Number(reviewRating.value);

    const comentario = reviewComment.value.trim();

    // Validar nome
    if (nome.length < 3 || nome.length > 100) {

        mostrarMensagem(
            "Informe um nome com pelo menos 3 caracteres.",
            true
        );

        reviewerName.focus();

        return;

    }

    // Validar unidade
    const lojaSelecionada = lojas.find(
        loja => String(loja.id) === String(lojaId)
    );

    if (!lojaSelecionada) {

        mostrarMensagem(
            "Selecione uma unidade disponível.",
            true
        );

        storeSelect.focus();

        return;

    }

    // Validar nota
    if (!nota || nota < 1 || nota > 5) {

        mostrarMensagem(
            "Selecione uma nota de 1 a 5 estrelas.",
            true
        );

        return;

    }

    // Validar comentário
    if (comentario.length < 10) {

        mostrarMensagem(
            "O comentário precisa ter pelo menos 10 caracteres.",
            true
        );

        reviewComment.focus();

        return;

    }

    submitReviewButton.disabled = true;
    submitReviewButton.textContent = "Enviando...";

    try {

        const novaAvaliacao = {

            instituicao_id: instituicao.id,

            loja_id: Number(lojaId),

            nome_avaliador: nome,

            nota: nota,

            comentario: comentario

        };

        const { error } = await supabaseClient
            .from("avaliacoes")
            .insert(novaAvaliacao);

        if (error) throw error;

        await carregarAvaliacoes();

        mostrarMensagem(
            "Avaliação publicada com sucesso!",
            false
        );

        reviewForm.reset();

        reviewRating.value = "";

        atualizarEstrelas(0);

        elemento("ratingMessage").textContent =
            "Selecione de 1 a 5 estrelas.";

        setTimeout(fecharFormulario, 1500);

    } catch (erro) {

        console.error("Erro ao publicar avaliação:", erro);

        mostrarMensagem(
            "Não foi possível publicar a avaliação. Verifique as permissões do Supabase.",
            true
        );

    } finally {

        submitReviewButton.disabled = false;

        submitReviewButton.textContent = "Enviar avaliação";

    }

}


// ======================================
// MENSAGENS
// ======================================

function mostrarMensagem(mensagem, erro) {

    formMessage.textContent = mensagem;

    formMessage.className = erro
        ? "form-message error"
        : "form-message";

}


// ======================================
// MENU RESPONSIVO
// ======================================

function configurarMenu() {

    const menuToggle = elemento("menuToggle");

    const nav = elemento("nav");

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
// ERROS DA PÁGINA
// ======================================

function mostrarErro(mensagem) {

    const main = document.querySelector("main");

    if (!main) return;

    main.innerHTML = "";

    const container = document.createElement("div");

    container.className = "container";

    container.style.padding = "80px 0";
    container.style.textAlign = "center";

    const titulo = document.createElement("h1");

    titulo.textContent = "Ops!";

    const texto = document.createElement("p");

    texto.textContent = mensagem;

    const link = document.createElement("a");

    link.href = "index.html";
    link.className = "btn-primary";
    link.textContent = "Voltar ao início";

    container.appendChild(titulo);
    container.appendChild(texto);
    container.appendChild(link);

    main.appendChild(container);

}
