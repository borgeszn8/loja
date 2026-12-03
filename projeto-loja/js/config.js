/* =========================================================================
   config.js — Constantes globais da loja
   -------------------------------------------------------------------------
   Tudo que depende do cliente está marcado como (AINDA EM DEFINIÇÃO).
   Para trocar o nome da marca em TODO o site, altere apenas BRAND_NAME.
   ========================================================================= */

const CONFIG = {
  /* Identidade ------------------------------------------------------------ */
  BRAND_NAME: "Nome da Marca",                 // (AINDA EM DEFINIÇÃO)
  SLOGAN: "Sua essência, sua assinatura.",      // (AINDA EM DEFINIÇÃO) — texto provisório
  // Caminho da logo a partir da raiz do projeto. Para usar a logo oficial,
  // basta substituir o arquivo (ex.: assets/img/logo.png) e apontar aqui.
  LOGO_IMG: "assets/img/logo.svg",              // (AINDA EM DEFINIÇÃO)
  LOGO_COM_TEXTO: true,                         // exibe o nome da marca ao lado do ícone placeholder

  /* Regras comerciais (todas fictícias) ----------------------------------- */
  FRETE_GRATIS_MIN: 299,     // (AINDA EM DEFINIÇÃO) valor mínimo para frete grátis
  PARCELAS_MAX: 10,          // (AINDA EM DEFINIÇÃO) parcelas sem juros
  PARCELA_MINIMA: 25,        // (AINDA EM DEFINIÇÃO) valor mínimo de cada parcela
  PIX_DESCONTO: 0.05,        // (AINDA EM DEFINIÇÃO) 5% de desconto no Pix
  PONTOS_POR_REAL: 1,        // (AINDA EM DEFINIÇÃO) 1 ponto a cada R$ 1
  VALOR_PONTO: 0.05,         // (AINDA EM DEFINIÇÃO) 100 pontos = R$ 5,00
  EMBALAGEM_PRESENTE: 12.9,  // (AINDA EM DEFINIÇÃO)
  MAX_AMOSTRAS: 3,
  MAX_COMPARAR: 3,

  /* Níveis de fidelidade — nomes e regras (AINDA EM DEFINIÇÃO) ------------ */
  NIVEIS: [
    { nome: "Rosé",  min: 0,    beneficio: "5% OFF no aniversário" },
    { nome: "Bordô", min: 1500, beneficio: "Frete grátis acima de R$ 199 + amostra extra" },
    { nome: "Gold",  min: 4000, beneficio: "Frete grátis sempre + consultoria VIP" }
  ],

  /* Contato e redes (AINDA EM DEFINIÇÃO) ---------------------------------- */
  WHATSAPP: "5500000000000",
  TELEFONE: "(00) 0000-0000",
  EMAIL: "contato@nomedamarca.com.br",
  CNPJ: "00.000.000/0001-00",
  ENDERECO_SEDE: "Endereço da sede (AINDA EM DEFINIÇÃO)",
  REDES: { instagram: "#", facebook: "#", tiktok: "#", youtube: "#" },

  /* Barra de anúncio rotativa -------------------------------------------- */
  ANUNCIOS: [
    "Frete grátis acima de R$ 299",
    "Amostra grátis em todo pedido",
    "Parcele em até 10x sem juros",
    "5% OFF no Pix"
  ],

  /* Benefícios (textos AINDA EM DEFINIÇÃO) ------------------------------- */
  BENEFICIOS: [
    { icone: "truck", titulo: "Enviamos seu pedido", texto: "para todo o Brasil" },
    { icone: "credit-card", titulo: "Parcele suas compras", texto: "em até 10x no cartão" },
    { icone: "badge-check", titulo: "Produtos 100% originais", texto: "com nota fiscal" },
    { icone: "rotate-ccw", titulo: "Troque ou devolva", texto: "em até 30 dias" }
  ],

  /* Técnico --------------------------------------------------------------- */
  STORAGE_PREFIX: "mdm_",
  DATA_VERSION: 3   // incrementar força a recriação dos dados de demonstração
};

/* Caminho relativo até a raiz do projeto (index.html na raiz, demais em /pages) */
const ROOT = /\/pages\//.test(location.pathname.replace(/\\/g, "/")) ? "../" : "";

/** Monta um caminho a partir da raiz do projeto. Ex.: url("pages/catalogo.html") */
function url(caminho) { return ROOT + caminho; }
/** Monta o caminho de uma página interna. Ex.: pagina("produto.html?id=p1") */
function pagina(nome) { return ROOT + "pages/" + nome; }
