/* =========================================================================
   main.js — Componentes globais
   Cabeçalho, rodapé, barra de anúncio, mega menu, busca com sugestões,
   minicarrinho, menu mobile, toasts, modais, banner de cookies, card de
   produto, barra de comparação e layout dos painéis internos.
   ========================================================================= */

/* ---------- Formatadores ------------------------------------------------- */
const fmtMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
function moeda(v) { return fmtMoeda.format(+v || 0); }
function dataBR(iso) { if (!iso) return "—"; const d = new Date(iso.length === 10 ? iso + "T12:00:00" : iso); return d.toLocaleDateString("pt-BR"); }
function horaBR(iso) { return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }); }
function dataHoraBR(iso) { return dataBR(iso) + " às " + horaBR(iso); }
function escapeHTML(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function param(nome) { return new URLSearchParams(location.search).get(nome); }
function iniciais(nome) { return String(nome).split(" ").filter(Boolean).slice(0, 2).map(p => p[0]).join("").toUpperCase(); }
function formatarCPF(cpf) { const d = String(cpf).replace(/\D/g, ""); return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4"); }
/* Mascaramento (LGPD) */
function mascararCPF(cpf) { const d = String(cpf).replace(/\D/g, ""); return `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**`; }
function mascararTelefone(t) { const d = String(t).replace(/\D/g, ""); return `(${d.slice(0, 2)}) *****-${d.slice(-4)}`; }
function mascararEmail(e) { const [u, dom] = String(e).split("@"); return u.slice(0, 2) + "***@" + dom; }
/** Parcelamento sem juros respeitando parcela mínima */
function parcelamento(valor) {
  const n = Math.max(1, Math.min(CONFIG.PARCELAS_MAX, Math.floor(valor / CONFIG.PARCELA_MINIMA)));
  return { n, valor: valor / n };
}
function textoParcela(valor) { const p = parcelamento(valor); return p.n > 1 ? `ou ${p.n}x de ${moeda(p.valor)} sem juros` : "à vista"; }
const ROTULO_SELO = { lancamento: "Lançamento", oferta: "Oferta", "mais-vendido": "Mais vendido", "edicao-limitada": "Edição limitada", kit: "Kit", importado: "Original importado", nacional: "Nacional", vegano: "Vegano", "cruelty-free": "Cruelty free" };
const ROTULO_CANAL = { site: "Site", loja: "Loja física", whatsapp: "WhatsApp", instagram: "Instagram", telefone: "Telefone" };
const ICONE_CANAL = { site: "monitor", loja: "store", whatsapp: "message-circle", instagram: "instagram", telefone: "phone" };
const ROTULO_STATUS_PEDIDO = { recebido: "Pedido recebido", pago: "Pagamento aprovado", separacao: "Em separação", enviado: "Enviado", "pronto-retirada": "Pronto para retirada", transito: "Em trânsito", entregue: "Entregue", cancelado: "Cancelado" };
const ROTULO_PAGAMENTO = { pix: "Pix", cartao: "Cartão de crédito", boleto: "Boleto", dinheiro: "Dinheiro" };

/* ---------- Ícones (Lucide) --------------------------------------------- */
function icones() { if (window.lucide) lucide.createIcons({ attrs: { "stroke-width": 1.6 } }); }

/* =========================================================================
   IMAGENS DE PRODUTO (placeholders em SVG)
   Enquanto as fotos oficiais não chegam (AINDA EM DEFINIÇÃO), cada produto
   recebe uma ilustração vetorial no enquadramento padrão (produto recortado
   em fundo branco/nude). Para usar fotos reais, adicione `imagens: [url1, url2]`
   ao produto — elas terão prioridade.
   ========================================================================= */
const cacheImg = new Map();
function luminancia(hex) {
  const h = hex.replace("#", ""); const [r, g, b] = [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
function imagemProduto(p, opts = {}) {
  if (p.imagens && p.imagens.length) return p.imagens[opts.alt ? 1 : 0] || p.imagens[0];
  const cor = opts.cor || p.cor || "#E8B4B8";
  const chave = [p.id, cor, opts.alt ? 1 : 0, opts.transparente ? 1 : 0].join("|");
  if (cacheImg.has(chave)) return cacheImg.get(chave);
  const ouro = "#C9A45C", vinho = "#4A0D1A";
  const marca = getMarcaPorId(p.marca);
  const sig = escapeHTML(marca ? marca.sigla : "");
  const linha = escapeHTML((p.linha || "").toUpperCase()).slice(0, 18);
  const txt = luminancia(cor) < 0.5 ? "#FFFFFF" : vinho;
  const rotulo = (y, w = 92, h = 54) => `<rect x="${200 - w / 2}" y="${y}" width="${w}" height="${h}" rx="3" fill="#fff" opacity=".9"/><text x="200" y="${y + h / 2 + 1}" text-anchor="middle" font-family="Georgia,serif" font-size="17" fill="${vinho}" letter-spacing="2">${sig}</text><text x="200" y="${y + h / 2 + 16}" text-anchor="middle" font-family="Arial,sans-serif" font-size="7.5" fill="${vinho}" letter-spacing="1.5">${linha}</text>`;
  const brilho = (x, y, w, h, rx) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="url(#br)"/>`;
  const formas = {
    perfume: `<rect x="172" y="88" width="56" height="50" rx="6" fill="${ouro}"/><rect x="183" y="135" width="34" height="18" fill="#d9c8a9"/><rect x="128" y="150" width="144" height="192" rx="20" fill="${cor}"/>${brilho(128, 150, 144, 192, 20)}${rotulo(218, 100, 58)}`,
    spray: `<rect x="179" y="60" width="42" height="42" rx="6" fill="${ouro}"/><rect x="187" y="100" width="26" height="14" fill="#d9c8a9"/><rect x="150" y="112" width="100" height="230" rx="26" fill="${cor}"/>${brilho(150, 112, 100, 230, 26)}${rotulo(200, 80, 62)}`,
    tubo: `<rect x="144" y="58" width="112" height="14" rx="2" fill="${cor}" opacity=".85"/><path d="M146 70 H254 L242 298 H158 Z" fill="${cor}"/><path d="M146 70 H254 L242 298 H158 Z" fill="url(#br)"/><rect x="164" y="296" width="72" height="46" rx="8" fill="${ouro}"/>${rotulo(150, 84, 60)}`,
    pote: `<rect x="104" y="168" width="192" height="54" rx="12" fill="${ouro}"/><rect x="112" y="218" width="176" height="124" rx="22" fill="${cor}"/>${brilho(112, 218, 176, 124, 22)}${rotulo(250, 110, 58)}`,
    "conta-gotas": `<ellipse cx="200" cy="96" rx="20" ry="28" fill="${vinho}"/><rect x="180" y="114" width="40" height="40" rx="4" fill="${ouro}"/><rect x="146" y="152" width="108" height="190" rx="18" fill="${cor}"/>${brilho(146, 152, 108, 190, 18)}${rotulo(216, 88, 58)}`,
    batom: `<path d="M178 92 L222 116 V182 H178 Z" fill="${cor}"/><rect x="172" y="180" width="56" height="44" rx="3" fill="${ouro}"/><rect x="166" y="222" width="68" height="120" rx="6" fill="${vinho}"/><text x="200" y="290" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="#fff" letter-spacing="2">${sig}</text>`,
    paleta: `<rect x="90" y="120" width="220" height="210" rx="24" fill="${vinho}"/><rect x="104" y="134" width="192" height="182" rx="16" fill="#F6ECE3"/><circle cx="158" cy="190" r="38" fill="${cor}"/><circle cx="242" cy="190" r="38" fill="#f0cdbf"/><circle cx="158" cy="268" r="34" fill="#d99a8f"/><circle cx="242" cy="268" r="34" fill="${ouro}" opacity=".85"/>`,
    caixa: `<rect x="100" y="178" width="200" height="164" rx="8" fill="${cor}"/><rect x="88" y="146" width="224" height="44" rx="6" fill="${cor}"/><rect x="88" y="146" width="224" height="44" rx="6" fill="#000" opacity=".06"/><rect x="188" y="146" width="24" height="196" fill="${vinho}"/><ellipse cx="176" cy="134" rx="28" ry="14" fill="${vinho}" transform="rotate(-22 176 134)"/><ellipse cx="224" cy="134" rx="28" ry="14" fill="${vinho}" transform="rotate(22 224 134)"/><circle cx="200" cy="142" r="9" fill="${ouro}"/><text x="145" y="270" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="${txt}" letter-spacing="2">${sig}</text>`,
    bolsa: `<path d="M150 172 Q150 92 200 92 Q250 92 250 172" fill="none" stroke="${ouro}" stroke-width="7"/><clipPath id="cb"><rect x="100" y="160" width="200" height="172" rx="26"/></clipPath><rect x="100" y="160" width="200" height="172" rx="26" fill="${cor}"/><g clip-path="url(#cb)" stroke="#fff" stroke-opacity=".35" stroke-width="2"><path d="M60 160 L240 340 M110 160 L290 340 M160 160 L340 340 M10 160 L190 340 M340 160 L160 340 M290 160 L110 340 M240 160 L60 340 M390 160 L210 340"/></g><rect x="184" y="214" width="32" height="22" rx="4" fill="${ouro}"/>`,
    frasco: `<path d="M200 70 H252 V82 H212 Z" fill="${vinho}"/><rect x="182" y="78" width="36" height="34" rx="4" fill="${vinho}"/><rect x="150" y="110" width="100" height="232" rx="20" fill="${cor}"/>${brilho(150, 110, 100, 232, 20)}${rotulo(196, 80, 62)}`
  };
  const fundo = opts.transparente ? "" : opts.alt
    ? `<rect width="400" height="400" fill="#F6ECE3"/><circle cx="330" cy="78" r="70" fill="#F3C9CF" opacity=".55"/><circle cx="64" cy="330" r="46" fill="#fff" opacity=".7"/><circle cx="96" cy="300" r="20" fill="#E8B4B8" opacity=".5"/>`
    : `<rect width="400" height="400" fill="#FFFFFF"/>`;
  const transf = opts.alt ? `transform="translate(200 210) rotate(-7) scale(.94) translate(-200 -210)"` : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="br" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".32" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".1"/></linearGradient></defs>${fundo}<ellipse cx="200" cy="352" rx="112" ry="11" fill="#2B1D1F" opacity=".09"/><g ${transf}>${formas[p.formato] || formas.perfume}</g></svg>`;
  const uri = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  cacheImg.set(chave, uri);
  return uri;
}

/* ---------- Logo ---------------------------------------------------------- */
function logoHTML(variante = "escura", comLink = true) {
  const img = `<img src="${url(CONFIG.LOGO_IMG)}" alt="" class="logo__icone" width="34" height="34">`;
  const texto = CONFIG.LOGO_COM_TEXTO ? `<span class="logo__texto"><span class="logo__nome">${escapeHTML(CONFIG.BRAND_NAME)}</span><span class="logo__sub">fragrâncias & beleza</span></span>` : "";
  const conteudo = `${img}${texto}`;
  return comLink
    ? `<a href="${url("index.html")}" class="logo logo--${variante}" aria-label="${escapeHTML(CONFIG.BRAND_NAME)} — página inicial">${conteudo}</a>`
    : `<span class="logo logo--${variante}">${conteudo}</span>`;
}

/* ---------- Estrelas e card de produto ---------------------------------- */
function estrelas(nota, total = null) {
  const cheias = Math.round(nota);
  let h = `<span class="estrelas" aria-label="Avaliação ${String(nota).replace(".", ",")} de 5">`;
  for (let i = 1; i <= 5; i++) h += `<span class="estrela${i <= cheias ? " estrela--cheia" : ""}" aria-hidden="true">★</span>`;
  if (total !== null) h += `<span class="estrelas__total">(${total})</span>`;
  return h + "</span>";
}
function selosHTML(p, limite = 2) {
  const ordem = ["lancamento", "oferta", "mais-vendido", "edicao-limitada", "kit"];
  const lista = ordem.filter(s => p.selos.includes(s)).slice(0, limite);
  if (produtoEsgotado(p)) lista.unshift("esgotado");
  return lista.map(s => `<span class="selo selo--${s}">${s === "esgotado" ? "Esgotado" : ROTULO_SELO[s]}</span>`).join("");
}
function linkProduto(p) { return pagina("produto.html?id=" + p.id); }

/** Card de produto padrão — reutilizado em todo o site */
function cardProduto(p, opts = {}) {
  const v = precoBase(p);
  const favorito = getFavoritos().includes(p.id);
  const comparando = getComparar().includes(p.id);
  const marca = getMarcaPorId(p.marca);
  const esgotado = produtoEsgotado(p);
  const volume = p.variacoes.length === 1 && p.tipoVariacao === "volume" ? ` — ${v.rotulo}` : "";
  const desconto = v.precoAntigo ? Math.round((1 - v.preco / v.precoAntigo) * 100) : 0;
  const familia = p.familia ? p.familia[0].toUpperCase() + p.familia.slice(1) : "";
  const info = opts.detalhes && p.familia ? `<p class="card-produto__detalhes">${escapeHTML(p.concentracao || "")}${p.concentracao ? " • " : ""}${escapeHTML(familia)}${p.notas ? `<br><span>${escapeHTML(p.notas.coracao)}</span>` : ""}</p>` : "";
  return `
  <article class="card-produto${esgotado ? " card-produto--esgotado" : ""}${opts.lista ? " card-produto--lista" : ""}" data-id="${p.id}">
    <div class="card-produto__midia">
      <a href="${linkProduto(p)}" class="card-produto__imgs" tabindex="-1" aria-hidden="true">
        <img src="${imagemProduto(p)}" alt="" loading="lazy" class="card-produto__img">
        <img src="${imagemProduto(p, { alt: true })}" alt="" loading="lazy" class="card-produto__img card-produto__img--2">
      </a>
      <div class="card-produto__selos">${selosHTML(p)}${desconto ? `<span class="selo selo--desconto">-${desconto}%</span>` : ""}</div>
      <button class="card-produto__fav${favorito ? " ativo" : ""}" data-acao="favoritar" data-id="${p.id}" aria-pressed="${favorito}" aria-label="${favorito ? "Remover dos" : "Adicionar aos"} favoritos: ${escapeHTML(p.nome)}"><i data-lucide="heart"></i></button>
    </div>
    <div class="card-produto__info">
      ${estrelas(p.avaliacao, p.numAvaliacoes)}
      <p class="card-produto__marca">${escapeHTML(marca ? marca.nome : "")}</p>
      <h3 class="card-produto__nome"><a href="${linkProduto(p)}">${escapeHTML(p.nome)}${escapeHTML(volume)}</a></h3>
      ${info}
      <div class="preco">
        ${v.precoAntigo ? `<s class="preco__antigo">${moeda(v.precoAntigo)}</s>` : ""}
        <strong class="preco__atual">${p.variacoes.length > 1 && p.variacoes.some(x => x.preco !== v.preco) ? '<small>a partir de</small> ' : ""}${moeda(v.preco)}</strong>
        <span class="preco__parcela">${textoParcela(v.preco)}</span>
      </div>
      ${esgotado
        ? `<button class="btn btn-contorno btn-bloco" data-acao="avise-me" data-id="${p.id}"><i data-lucide="bell"></i> Avise-me quando chegar</button>`
        : `<button class="btn btn-primario btn-bloco" data-acao="comprar" data-id="${p.id}"><i data-lucide="shopping-cart"></i> Comprar</button>`}
      <label class="card-produto__comparar"><input type="checkbox" data-acao="comparar" data-id="${p.id}" ${comparando ? "checked" : ""}> Comparar</label>
    </div>
  </article>`;
}

/** Card compacto (listas laterais, minicarrinho, sugestões) */
function cardMini(p, extra = "") {
  const v = precoBase(p);
  return `<div class="card-mini"><a href="${linkProduto(p)}"><img src="${imagemProduto(p)}" alt="${escapeHTML(p.nome)}" loading="lazy"></a>
    <div class="card-mini__info"><a href="${linkProduto(p)}" class="card-mini__nome">${escapeHTML(p.nome)}</a>
    <span class="card-mini__preco">${moeda(v.preco)}</span>${extra}</div></div>`;
}

/** Estado vazio amigável */
function estadoVazio(icone, titulo, texto, botao = "") {
  return `<div class="vazio"><span class="vazio__icone"><i data-lucide="${icone}"></i></span><h3>${titulo}</h3><p>${texto}</p>${botao}</div>`;
}

/* =========================================================================
   FAVORITOS E COMPARAÇÃO
   ========================================================================= */
function clienteAtual() { const s = getSessao(); return s && s.perfil === "cliente" ? getClientePorId(s.id) : null; }
function getFavoritos() { const c = clienteAtual(); return c ? c.favoritos : DB.get("favoritos_visitante", []); }
function alternarFavorito(id) {
  const c = clienteAtual();
  let lista = getFavoritos().slice();
  const adicionou = !lista.includes(id);
  lista = adicionou ? [...lista, id] : lista.filter(x => x !== id);
  if (c) {
    c.favoritos = lista; salvarCliente(c);
    if (adicionou) adicionarEventoJornada({ clienteId: c.id, canal: "site", lojaId: null, tipo: "favorito", descricao: `Favoritou ${getProdutoPorId(id).nome}.` });
  } else DB.set("favoritos_visitante", lista);
  atualizarContadores();
  return adicionou;
}
function getComparar() { return DB.get("comparar", []); }
function alternarComparar(id) {
  let l = getComparar();
  if (l.includes(id)) l = l.filter(x => x !== id);
  else {
    if (l.length >= CONFIG.MAX_COMPARAR) { toast(`Você pode comparar até ${CONFIG.MAX_COMPARAR} produtos.`, "erro"); return false; }
    l.push(id);
  }
  DB.set("comparar", l);
  renderBarraComparar();
  return true;
}

/** Recomendações: favoritos, quiz, compras e famílias olfativas; visitante = mais populares */
function recomendarProdutos(clienteId = null, n = 4, excluir = []) {
  const todos = getProdutos().filter(p => !produtoEsgotado(p) && !excluir.includes(p.id));
  const c = clienteId ? getClientePorId(clienteId) : clienteAtual();
  if (!c) return todos.sort((a, b) => b.vendidos - a.vendidos).slice(0, n);
  const fav = c.favoritos.map(getProdutoPorId).filter(Boolean);
  const comprados = getPedidos({ clienteId: c.id }).flatMap(p => p.itens.map(i => i.produtoId));
  const familias = new Set([...(c.perfilOlfativo.familias || []), ...fav.map(p => p.familia).filter(Boolean)]);
  const linhas = new Set([...fav.map(p => p.linha), ...comprados.map(id => (getProdutoPorId(id) || {}).linha)]);
  const termos = (c.buscas || []).join(" ").toLowerCase();
  return todos
    .filter(p => !c.favoritos.includes(p.id))
    .map(p => ({ p, s: (familias.has(p.familia) ? 3 : 0) + (linhas.has(p.linha) ? 2 : 0) + (termos.includes((p.linha || "").split(" ")[0].toLowerCase()) ? 2 : 0) + p.avaliacao / 5 - (comprados.includes(p.id) ? 2 : 0) }))
    .sort((a, b) => b.s - a.s).slice(0, n).map(x => x.p);
}

/* =========================================================================
   TOASTS E MODAIS
   ========================================================================= */
function toast(mensagem, tipo = "sucesso") {
  let area = document.getElementById("toasts");
  if (!area) { area = document.createElement("div"); area.id = "toasts"; area.className = "toasts"; area.setAttribute("aria-live", "polite"); document.body.appendChild(area); }
  const icone = { sucesso: "check-circle-2", erro: "alert-circle", info: "info" }[tipo] || "info";
  const el = document.createElement("div");
  el.className = `toast toast--${tipo}`;
  el.setAttribute("role", tipo === "erro" ? "alert" : "status");
  el.innerHTML = `<i data-lucide="${icone}"></i><span>${escapeHTML(mensagem)}</span><button class="toast__fechar" aria-label="Fechar aviso"><i data-lucide="x"></i></button>`;
  area.appendChild(el); icones();
  const remover = () => { el.classList.add("toast--saindo"); setTimeout(() => el.remove(), 300); };
  el.querySelector("button").addEventListener("click", remover);
  setTimeout(remover, 4200);
}

/**
 * Abre um modal acessível.
 * acoes: [{ texto, classe, acao(fechar) }] — sem acao, o botão apenas fecha.
 */
function abrirModal({ titulo, html, acoes = [], largura = "" }) {
  const anterior = document.activeElement;
  const fundo = document.createElement("div");
  fundo.className = "modal-fundo";
  const idTitulo = uid("mt");
  fundo.innerHTML = `<div class="modal ${largura}" role="dialog" aria-modal="true" aria-labelledby="${idTitulo}">
      <header class="modal__topo"><h2 id="${idTitulo}">${titulo}</h2><button class="btn-icone" data-fechar aria-label="Fechar"><i data-lucide="x"></i></button></header>
      <div class="modal__corpo">${html}</div>
      ${acoes.length ? `<footer class="modal__acoes"></footer>` : ""}
    </div>`;
  document.body.appendChild(fundo);
  document.body.classList.add("sem-rolagem");
  const fechar = () => { fundo.classList.add("saindo"); document.removeEventListener("keydown", onKey); setTimeout(() => { fundo.remove(); if (!document.querySelector(".modal-fundo, .gaveta.aberta")) document.body.classList.remove("sem-rolagem"); }, 200); anterior && anterior.focus && anterior.focus(); };
  const rodape = fundo.querySelector(".modal__acoes");
  acoes.forEach(a => {
    const b = document.createElement("button");
    b.className = "btn " + (a.classe || "btn-contorno");
    b.textContent = a.texto;
    b.addEventListener("click", () => (a.acao ? a.acao(fechar) : fechar()));
    rodape.appendChild(b);
  });
  const onKey = e => {
    if (e.key === "Escape") fechar();
    if (e.key === "Tab") { // mantém o foco dentro do modal
      const foco = [...fundo.querySelectorAll("button, a[href], input, select, textarea, [tabindex]:not([tabindex='-1'])")].filter(x => !x.disabled);
      if (!foco.length) return;
      if (e.shiftKey && document.activeElement === foco[0]) { e.preventDefault(); foco[foco.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === foco[foco.length - 1]) { e.preventDefault(); foco[0].focus(); }
    }
  };
  document.addEventListener("keydown", onKey);
  fundo.addEventListener("click", e => { if (e.target === fundo || e.target.closest("[data-fechar]")) fechar(); });
  icones();
  setTimeout(() => (fundo.querySelector(".modal__corpo input, .modal__corpo select, .modal__corpo textarea") || fundo.querySelector("[data-fechar]")).focus(), 30);
  return { fechar, el: fundo };
}
/** Modal de confirmação que devolve uma Promise<boolean> */
function confirmar(titulo, texto, textoBotao = "Confirmar", perigo = false) {
  return new Promise(resolve => {
    let respondeu = false;
    const m = abrirModal({
      titulo, html: `<p>${texto}</p>`,
      acoes: [
        { texto: "Cancelar", classe: "btn-contorno", acao: f => { respondeu = true; f(); resolve(false); } },
        { texto: textoBotao, classe: perigo ? "btn-perigo" : "btn-primario", acao: f => { respondeu = true; f(); resolve(true); } }
      ]
    });
    const obs = new MutationObserver(() => { if (!document.body.contains(m.el)) { obs.disconnect(); if (!respondeu) resolve(false); } });
    obs.observe(document.body, { childList: true });
  });
}

/* ---------- Gavetas (minicarrinho, menu mobile, filtros) ----------------- */
function abrirGaveta(id) {
  const g = document.getElementById(id); if (!g) return;
  g.hidden = false;
  requestAnimationFrame(() => g.classList.add("aberta"));
  document.body.classList.add("sem-rolagem");
  g.dataset.retorno = document.activeElement ? (document.activeElement.id || "") : "";
  setTimeout(() => { const f = g.querySelector("button, a, input"); f && f.focus(); }, 60);
}
function fecharGaveta(id) {
  const g = typeof id === "string" ? document.getElementById(id) : id; if (!g) return;
  g.classList.remove("aberta");
  setTimeout(() => { g.hidden = true; if (!document.querySelector(".gaveta.aberta, .modal-fundo")) document.body.classList.remove("sem-rolagem"); }, 280);
}

/* ---------- Máscaras de formulário -------------------------------------- */
function mascara(input, fn) { if (!input) return; input.addEventListener("input", () => { input.value = fn(input.value.replace(/\D/g, "")); }); }
function mascaraCPF(i) { mascara(i, d => d.slice(0, 11).replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2")); }
function mascaraTelefone(i) { mascara(i, d => { d = d.slice(0, 11); return d.length > 10 ? d.replace(/(\d{2})(\d{5})(\d{0,4})/, "($1) $2-$3") : d.replace(/(\d{2})(\d{0,4})(\d{0,4})/, (m, a, b, c) => `(${a}) ${b}${c ? "-" + c : ""}`); }); }
function mascaraCEP(i) { mascara(i, d => d.slice(0, 8).replace(/(\d{5})(\d)/, "$1-$2")); }

/* =========================================================================
   CABEÇALHO E RODAPÉ DA LOJA
   ========================================================================= */
const LINKS_RAPIDOS = [
  ["Perfumes", "categoria.html?cat=perfumes"], ["Body Splash", "categoria.html?cat=body-splash"], ["Hidratantes", "categoria.html?cat=hidratantes"],
  ["Cremes e Manteigas", "categoria.html?cat=cremes-manteigas"], ["Esfoliantes", "categoria.html?cat=esfoliantes"], ["Skincare", "categoria.html?cat=skincare"],
  ["Maquiagem", "categoria.html?cat=maquiagem"], ["Kits e Presentes", "kits-presentes.html"], ["Acessórios", "categoria.html?cat=acessorios"],
  ["Marcas", "marcas.html"], ["Lançamentos", "lancamentos.html"], ["Ofertas", "ofertas.html"]
];

function renderCabecalho() {
  const alvo = document.getElementById("cabecalho"); if (!alvo) return;
  const s = getSessao();
  const contaHref = s ? pagina(painelDoPerfil(s.perfil)) : pagina("login.html");
  const contaRotulo = s ? `Olá, ${escapeHTML(s.nome.split(" ")[0])}` : "Entrar";
  const cats = getCategorias();
  alvo.outerHTML = `
  <a href="#conteudo" class="pular-link">Pular para o conteúdo</a>
  <div class="barra-anuncio" role="region" aria-label="Avisos da loja">
    <div class="container barra-anuncio__inner">
      <button class="barra-anuncio__seta" data-anuncio="-1" aria-label="Aviso anterior"><i data-lucide="chevron-left"></i></button>
      <p class="barra-anuncio__texto" aria-live="polite">${escapeHTML(CONFIG.ANUNCIOS[0])}</p>
      <button class="barra-anuncio__seta" data-anuncio="1" aria-label="Próximo aviso"><i data-lucide="chevron-right"></i></button>
    </div>
  </div>
  <header class="cabecalho" id="cabecalho-site">
    <div class="container cabecalho__principal">
      <button class="btn-icone cabecalho__hamburguer" data-acao="abrir-menu-mobile" aria-label="Abrir menu" aria-controls="menu-mobile"><i data-lucide="menu"></i></button>
      ${logoHTML()}
      <form class="busca" id="busca-form" role="search" action="${pagina("catalogo.html")}">
        <label for="busca-campo" class="sr-only">Buscar produto</label>
        <input id="busca-campo" name="q" type="search" placeholder="Buscar produto, marca ou categoria" autocomplete="off" aria-autocomplete="list" aria-controls="busca-sugestoes" aria-expanded="false">
        <button type="submit" class="busca__btn" aria-label="Buscar"><i data-lucide="search"></i></button>
        <button type="button" class="busca__fechar" data-acao="fechar-busca" aria-label="Fechar busca"><i data-lucide="x"></i></button>
        <div class="busca__sugestoes" id="busca-sugestoes" hidden></div>
      </form>
      <div class="cabecalho__acoes">
        <button class="btn-icone cabecalho__busca-mobile" data-acao="abrir-busca" aria-label="Abrir busca"><i data-lucide="search"></i></button>
        <a class="btn-icone cabecalho__conta" href="${contaHref}" aria-label="${s ? "Minha conta" : "Entrar"}"><i data-lucide="user"></i><span class="cabecalho__rotulo">${contaRotulo}</span></a>
        <a class="btn-icone cabecalho__fav" href="${pagina("favoritos.html")}" aria-label="Favoritos"><i data-lucide="heart"></i><span class="contador" data-contador="favoritos">0</span></a>
        <button class="btn-icone" data-acao="abrir-minicarrinho" aria-label="Abrir sacola" aria-controls="minicarrinho"><i data-lucide="shopping-bag"></i><span class="contador" data-contador="carrinho">0</span></button>
      </div>
    </div>
    <nav class="barra-categorias" aria-label="Categorias">
      <div class="container barra-categorias__inner">
        <button class="btn-categorias" data-acao="mega-menu" aria-expanded="false" aria-controls="mega-menu"><i data-lucide="menu"></i> Categorias</button>
        <ul class="links-rapidos">${LINKS_RAPIDOS.map(([t, h]) => `<li><a href="${pagina(h)}">${t}</a></li>`).join("")}</ul>
      </div>
      <div class="mega-menu" id="mega-menu" hidden>
        <div class="container mega-menu__grade">
          ${cats.map(c => {
            const exemplo = getProdutos().find(p => p.categoria === c.id);
            return `<div class="mega-menu__col">
              <a class="mega-menu__titulo" href="${pagina("categoria.html?cat=" + c.id)}">${exemplo ? `<img src="${imagemProduto(exemplo, { alt: true })}" alt="">` : ""}<span>${c.nome}</span></a>
              <ul>${c.subcategorias.map(sc => `<li><a href="${pagina(`categoria.html?cat=${c.id}&sub=${encodeURIComponent(sc)}`)}">${sc}</a></li>`).join("")}</ul>
            </div>`;
          }).join("")}
          <div class="mega-menu__destaque">
            <p class="pretitulo">Não sabe por onde começar?</p>
            <h3>Descubra sua fragrância ideal</h3>
            <a class="btn btn-secundario btn-sm" href="${pagina("quiz-fragrancia.html")}">Fazer o quiz</a>
          </div>
        </div>
      </div>
    </nav>
  </header>
  ${menuMobileHTML(s)}
  <aside class="gaveta gaveta--direita" id="minicarrinho" hidden aria-label="Sacola de compras">
    <div class="gaveta__fundo" data-acao="fechar-gaveta"></div>
    <div class="gaveta__painel" role="dialog" aria-modal="true" aria-labelledby="mc-titulo">
      <header class="gaveta__topo"><h2 id="mc-titulo">Minha sacola</h2><button class="btn-icone" data-acao="fechar-gaveta" aria-label="Fechar sacola"><i data-lucide="x"></i></button></header>
      <div class="gaveta__conteudo" id="minicarrinho-conteudo"></div>
    </div>
  </aside>`;
  iniciarBarraAnuncio();
  iniciarBusca();
  iniciarCabecalhoFixo();
}

function menuMobileHTML(s) {
  return `<aside class="gaveta gaveta--esquerda" id="menu-mobile" hidden aria-label="Menu">
    <div class="gaveta__fundo" data-acao="fechar-gaveta"></div>
    <div class="gaveta__painel" role="dialog" aria-modal="true" aria-label="Menu principal">
      <header class="gaveta__topo">${logoHTML()}<button class="btn-icone" data-acao="fechar-gaveta" aria-label="Fechar menu"><i data-lucide="x"></i></button></header>
      <div class="gaveta__conteudo menu-mobile">
        <a class="btn btn-primario btn-bloco" href="${s ? pagina(painelDoPerfil(s.perfil)) : pagina("login.html")}"><i data-lucide="user"></i> ${s ? "Minha conta" : "Entrar ou criar conta"}</a>
        <p class="menu-mobile__titulo">Categorias</p>
        <ul>${getCategorias().map(c => `<li><a href="${pagina("categoria.html?cat=" + c.id)}"><i data-lucide="${c.icone}"></i>${c.nome}</a></li>`).join("")}</ul>
        <p class="menu-mobile__titulo">Marcas</p>
        <ul>${getMarcas().map(m => `<li><a href="${pagina("marca.html?id=" + m.id)}"><span class="mini-marca">${escapeHTML(m.sigla)}</span>${escapeHTML(m.nome)}</a></li>`).join("")}</ul>
        <p class="menu-mobile__titulo">Descubra</p>
        <ul>
          <li><a href="${pagina("favoritos.html")}"><i data-lucide="heart"></i>Meus favoritos</a></li>
          <li><a href="${pagina("lancamentos.html")}"><i data-lucide="sparkle"></i>Lançamentos</a></li>
          <li><a href="${pagina("ofertas.html")}"><i data-lucide="percent"></i>Ofertas</a></li>
          <li><a href="${pagina("kits-presentes.html")}"><i data-lucide="gift"></i>Kits e presentes</a></li>
          <li><a href="${pagina("quiz-fragrancia.html")}"><i data-lucide="wand-sparkles"></i>Quiz de fragrância</a></li>
          <li><a href="${pagina("amostras.html")}"><i data-lucide="calendar-heart"></i>Amostras e consultoria</a></li>
          <li><a href="${pagina("comparar.html")}"><i data-lucide="columns-3"></i>Comparar produtos</a></li>
          <li><a href="${pagina("lojas.html")}"><i data-lucide="map-pin"></i>Nossas lojas</a></li>
          <li><a href="${pagina("contato.html")}"><i data-lucide="message-circle"></i>Contato</a></li>
        </ul>
      </div>
    </div>
  </aside>`;
}

/* Barra de anúncio rotativa */
function iniciarBarraAnuncio() {
  const txt = document.querySelector(".barra-anuncio__texto"); if (!txt) return;
  let i = 0, timer;
  const mostrar = d => { i = (i + d + CONFIG.ANUNCIOS.length) % CONFIG.ANUNCIOS.length; txt.classList.add("trocando"); setTimeout(() => { txt.textContent = CONFIG.ANUNCIOS[i]; txt.classList.remove("trocando"); }, 200); };
  const auto = () => { clearInterval(timer); if (!matchMedia("(prefers-reduced-motion: reduce)").matches) timer = setInterval(() => mostrar(1), 4500); };
  document.querySelectorAll("[data-anuncio]").forEach(b => b.addEventListener("click", () => { mostrar(+b.dataset.anuncio); auto(); }));
  auto();
}

/* Cabeçalho fixo e compacto ao rolar */
function iniciarCabecalhoFixo() {
  const cab = document.getElementById("cabecalho-site"); if (!cab) return;
  const onScroll = () => cab.classList.toggle("compacto", window.scrollY > 140);
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
}

/* Busca com sugestões (produtos, marcas e categorias) */
function iniciarBusca() {
  const form = document.getElementById("busca-form"); if (!form) return;
  const input = form.querySelector("input"); const caixa = document.getElementById("busca-sugestoes");
  if (param("q")) input.value = param("q");
  const fechar = () => { caixa.hidden = true; input.setAttribute("aria-expanded", "false"); };
  input.addEventListener("input", () => {
    const t = input.value.trim().toLowerCase();
    if (t.length < 2) return fechar();
    const prods = getProdutos().filter(p => (p.nome + " " + (getMarcaPorId(p.marca) || {}).nome + " " + p.linha + " " + p.categoria + " " + (p.familia || "")).toLowerCase().includes(t)).slice(0, 5);
    const marcas = getMarcas().filter(m => m.nome.toLowerCase().includes(t));
    const cats = getCategorias().filter(c => c.nome.toLowerCase().includes(t));
    if (!prods.length && !marcas.length && !cats.length) caixa.innerHTML = `<p class="busca__vazio">Nenhum resultado para “${escapeHTML(input.value)}”. Tente “vanilla”, “floral” ou “kit”.</p>`;
    else caixa.innerHTML = `
      ${cats.length || marcas.length ? `<div class="busca__chips">${cats.map(c => `<a class="chip" href="${pagina("categoria.html?cat=" + c.id)}"><i data-lucide="${c.icone}"></i>${c.nome}</a>`).join("")}${marcas.map(m => `<a class="chip" href="${pagina("marca.html?id=" + m.id)}">${escapeHTML(m.nome)}</a>`).join("")}</div>` : ""}
      ${prods.map(p => `<a class="busca__item" href="${linkProduto(p)}"><img src="${imagemProduto(p)}" alt=""><span><small>${escapeHTML(getMarcaPorId(p.marca).nome)}</small>${escapeHTML(p.nome)}</span><strong>${moeda(precoBase(p).preco)}</strong></a>`).join("")}
      <a class="busca__todos" href="${pagina("catalogo.html?q=" + encodeURIComponent(input.value.trim()))}">Ver todos os resultados <i data-lucide="arrow-right"></i></a>`;
    caixa.hidden = false; input.setAttribute("aria-expanded", "true"); icones();
  });
  input.addEventListener("keydown", e => { if (e.key === "Escape") fechar(); });
  document.addEventListener("click", e => { if (!form.contains(e.target)) fechar(); });
  form.addEventListener("submit", e => {
    e.preventDefault();
    const q = input.value.trim(); if (!q) return input.focus();
    const c = clienteAtual();
    if (c) { c.buscas = [q, ...c.buscas.filter(b => b !== q)].slice(0, 8); salvarCliente(c); }
    location.href = pagina("catalogo.html?q=" + encodeURIComponent(q));
  });
}

function renderRodape() {
  const alvo = document.getElementById("rodape"); if (!alvo) return;
  const ano = new Date().getFullYear();
  alvo.outerHTML = `
  <section class="newsletter" aria-labelledby="nl-titulo">
    <div class="container newsletter__inner">
      <div class="newsletter__texto">
        <h2 id="nl-titulo">Fique por dentro e ganhe benefícios</h2>
        <p>Lançamentos, ofertas exclusivas e dicas de beleza no seu e-mail. Ganhe 10% OFF na primeira compra.</p>
        <form class="newsletter__form" id="form-newsletter" novalidate>
          <div class="newsletter__linha">
            <label for="nl-email" class="sr-only">Seu e-mail</label>
            <input id="nl-email" type="email" placeholder="Digite seu e-mail" required>
            <button class="btn btn-secundario" type="submit">Inscrever-se</button>
          </div>
          <label class="check check--claro"><input type="checkbox" id="nl-lgpd"> <span>Aceito receber comunicações e concordo com a <a href="${pagina("contato.html#privacidade")}">Política de Privacidade</a> (LGPD).</span></label>
        </form>
      </div>
      <ul class="newsletter__beneficios">
        <li><i data-lucide="truck"></i><span><strong>Frete grátis</strong>acima de ${moeda(CONFIG.FRETE_GRATIS_MIN)}</span></li>
        <li><i data-lucide="refresh-ccw"></i><span><strong>Troca fácil</strong>em até 30 dias</span></li>
        <li><i data-lucide="shield-check"></i><span><strong>Pagamento seguro</strong>ambiente protegido</span></li>
      </ul>
    </div>
  </section>
  <footer class="rodape">
    <div class="container rodape__grade">
      <div class="rodape__marca">
        ${logoHTML()}
        <p class="rodape__slogan">${escapeHTML(CONFIG.SLOGAN)}</p>
        <div class="redes" aria-label="Redes sociais (AINDA EM DEFINIÇÃO)">
          <a href="${CONFIG.REDES.instagram}" aria-label="Instagram"><i data-lucide="instagram"></i></a>
          <a href="${CONFIG.REDES.facebook}" aria-label="Facebook"><i data-lucide="facebook"></i></a>
          <a href="${CONFIG.REDES.tiktok}" aria-label="TikTok"><i data-lucide="music-2"></i></a>
          <a href="${CONFIG.REDES.youtube}" aria-label="YouTube"><i data-lucide="youtube"></i></a>
        </div>
      </div>
      <nav aria-label="Loja"><h3>Loja</h3><ul>
        <li><a href="${pagina("catalogo.html")}">Todos os produtos</a></li><li><a href="${pagina("categoria.html?cat=perfumes")}">Perfumes</a></li>
        <li><a href="${pagina("categoria.html?cat=body-splash")}">Body Splash</a></li><li><a href="${pagina("kits-presentes.html")}">Kits e presentes</a></li>
        <li><a href="${pagina("ofertas.html")}">Ofertas</a></li><li><a href="${pagina("marcas.html")}">Marcas</a></li></ul></nav>
      <nav aria-label="Descubra"><h3>Descubra</h3><ul>
        <li><a href="${pagina("lancamentos.html")}">Lançamentos</a></li><li><a href="${pagina("quiz-fragrancia.html")}">Quiz de fragrância</a></li>
        <li><a href="${pagina("amostras.html")}">Amostras</a></li><li><a href="${pagina("amostras.html#consultoria")}">Consultoria de beleza</a></li>
        <li><a href="${pagina("comparar.html")}">Comparar produtos</a></li></ul></nav>
      <nav aria-label="Institucional"><h3>Institucional</h3><ul>
        <li><a href="${pagina("contato.html#sobre")}">Sobre nós</a></li><li><a href="${pagina("contato.html#termos")}">Termos de uso</a></li>
        <li><a href="${pagina("contato.html#privacidade")}">Política de privacidade</a></li><li><a href="${pagina("contato.html#trocas")}">Política de troca</a></li>
        <li><a href="${pagina("contato.html#acessibilidade")}">Acessibilidade</a></li></ul></nav>
      <nav aria-label="Atendimento"><h3>Atendimento</h3><ul>
        <li><a href="${pagina("contato.html")}">Fale conosco</a></li><li><a href="https://wa.me/${CONFIG.WHATSAPP}" target="_blank" rel="noopener">WhatsApp (AINDA EM DEFINIÇÃO)</a></li>
        <li><a href="${pagina("meus-pedidos.html")}">Meus pedidos</a></li><li><a href="${pagina("lojas.html")}">Nossas lojas</a></li>
        <li><a href="${pagina("login.html")}">Área da equipe</a></li></ul></nav>
    </div>
    <div class="container rodape__pagamentos">
      <div><p class="rodape__mini-titulo">Formas de pagamento</p>
        <ul class="pagamentos"><li><i data-lucide="credit-card"></i>Crédito</li><li><i data-lucide="qr-code"></i>Pix</li><li><i data-lucide="barcode"></i>Boleto</li></ul></div>
      <div><p class="rodape__mini-titulo">Segurança</p><p class="selo-seguro"><i data-lucide="lock"></i>Site seguro (ilustrativo)</p></div>
    </div>
    <div class="rodape__base">
      <div class="container">
        <p>© ${ano} ${escapeHTML(CONFIG.BRAND_NAME)} (AINDA EM DEFINIÇÃO). CNPJ ${CONFIG.CNPJ} • ${escapeHTML(CONFIG.ENDERECO_SEDE)} • ${CONFIG.TELEFONE}</p>
        <p>Protótipo demonstrativo — preços, produtos e marcas fictícios.</p>
      </div>
    </div>
  </footer>
  <div class="barra-comparar" id="barra-comparar" hidden></div>`;
  const form = document.getElementById("form-newsletter");
  form.addEventListener("submit", e => {
    e.preventDefault();
    const email = document.getElementById("nl-email").value;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return toast("Informe um e-mail válido.", "erro");
    if (!document.getElementById("nl-lgpd").checked) return toast("Para se inscrever, aceite receber comunicações.", "erro");
    form.reset(); toast("Inscrição realizada! Use o cupom BEMVINDA10 na primeira compra.");
  });
}

/* Barra flutuante de comparação */
function renderBarraComparar() {
  const bar = document.getElementById("barra-comparar"); if (!bar) return;
  const l = getComparar().map(getProdutoPorId).filter(Boolean);
  document.querySelectorAll('input[data-acao="comparar"]').forEach(i => (i.checked = getComparar().includes(i.dataset.id)));
  if (!l.length || document.body.dataset.page === "comparar") { bar.hidden = true; return; }
  bar.hidden = false;
  bar.innerHTML = `<div class="container barra-comparar__inner">
    <div class="barra-comparar__itens">${l.map(p => `<span class="barra-comparar__item"><img src="${imagemProduto(p)}" alt="">${escapeHTML(p.nome)}<button data-acao="comparar-remover" data-id="${p.id}" aria-label="Remover ${escapeHTML(p.nome)} da comparação"><i data-lucide="x"></i></button></span>`).join("")}</div>
    <div class="barra-comparar__acoes"><button class="btn btn-claro btn-sm" data-acao="comparar-limpar">Limpar</button><a class="btn btn-secundario btn-sm" href="${pagina("comparar.html")}">Comparar (${l.length})</a></div></div>`;
  icones();
}

function atualizarContadores() {
  const nCar = typeof getCarrinho === "function" ? getCarrinho().reduce((t, i) => t + i.qtd, 0) : 0;
  const nFav = getFavoritos().length;
  document.querySelectorAll('[data-contador="carrinho"]').forEach(e => { e.textContent = nCar; e.hidden = !nCar; });
  document.querySelectorAll('[data-contador="favoritos"]').forEach(e => { e.textContent = nFav; e.hidden = !nFav; });
}

/* ---------- Modal de compra rápida (produtos com variações) -------------- */
function abrirCompraRapida(prod) {
  let vSel = prod.variacoes.find(v => estoqueVariacao(v) > 0) || prod.variacoes[0];
  const corpo = () => `
    <div class="compra-rapida">
      <img src="${imagemProduto(prod, { cor: vSel.cor })}" alt="${escapeHTML(prod.nome)}" id="cr-img">
      <div>
        <p class="card-produto__marca">${escapeHTML(getMarcaPorId(prod.marca).nome)}</p>
        <p class="compra-rapida__nome">${escapeHTML(prod.nome)}</p>
        <p class="preco"><strong class="preco__atual">${moeda(vSel.preco)}</strong><span class="preco__parcela">${textoParcela(vSel.preco)}</span></p>
        <p class="rotulo-campo">${prod.tipoVariacao === "cor" ? "Cor" : "Volume"}: <strong>${escapeHTML(vSel.rotulo)}</strong></p>
        <div class="variacoes" role="radiogroup" aria-label="Escolha a variação">
          ${prod.variacoes.map(v => `<button class="variacao${v.id === vSel.id ? " ativa" : ""}${v.cor ? " variacao--cor" : ""}" role="radio" aria-checked="${v.id === vSel.id}" data-var="${v.id}" ${estoqueVariacao(v) ? "" : "disabled"} ${v.cor ? `style="--cor:${v.cor}"` : ""}>${v.cor ? `<span class="sr-only">${escapeHTML(v.rotulo)}</span>` : escapeHTML(v.rotulo)}</button>`).join("")}
        </div>
      </div>
    </div>`;
  const m = abrirModal({
    titulo: "Escolha a opção", html: `<div id="cr-corpo">${corpo()}</div>`,
    acoes: [{ texto: "Ver detalhes", classe: "btn-contorno", acao: () => (location.href = linkProduto(prod)) },
      { texto: "Adicionar à sacola", classe: "btn-primario", acao: f => { if (adicionarAoCarrinho(prod.id, vSel.id, 1)) { f(); abrirMiniCarrinho(); } } }]
  });
  m.el.addEventListener("click", e => {
    const b = e.target.closest("[data-var]"); if (!b) return;
    vSel = prod.variacoes.find(v => v.id === b.dataset.var);
    document.getElementById("cr-corpo").innerHTML = corpo();
  });
}

function avisoChegada(prod) {
  const c = clienteAtual();
  abrirModal({
    titulo: "Avise-me quando chegar",
    html: `<p><strong>${escapeHTML(prod.nome)}</strong> está esgotado no momento. Deixe seu contato e avisaremos quando voltar ao estoque.</p>
      <div class="campo"><label for="aviso-email">E-mail</label><input id="aviso-email" type="email" value="${c ? escapeHTML(c.email) : ""}" placeholder="seu@email.com"></div>
      <p class="nota-demo">Demonstração: o interesse fica salvo apenas neste navegador.</p>`,
    acoes: [{ texto: "Cancelar" }, { texto: "Quero ser avisada", classe: "btn-primario", acao: f => {
      const v = document.getElementById("aviso-email").value;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return toast("Informe um e-mail válido.", "erro");
      salvarAviso(prod.id, c ? c.id : "visitante"); f(); toast("Pronto! Avisaremos assim que o produto chegar.");
    } }]
  });
}

/* =========================================================================
   AÇÕES GLOBAIS (delegação de eventos — nenhum JavaScript inline no HTML)
   ========================================================================= */
document.addEventListener("click", e => {
  const el = e.target.closest("[data-acao]"); if (!el) return;
  const acao = el.dataset.acao, id = el.dataset.id;
  switch (acao) {
    case "comprar": {
      const p = getProdutoPorId(id); if (!p) return;
      if (p.variacoes.length > 1) abrirCompraRapida(p);
      else if (adicionarAoCarrinho(p.id, p.variacoes[0].id, 1)) abrirMiniCarrinho();
      break;
    }
    case "add-sacola": {
      const p = getProdutoPorId(id);
      if (p && adicionarAoCarrinho(p.id, el.dataset.var || p.variacoes[0].id, 1)) toast(`${p.nome} adicionado à sacola.`);
      break;
    }
    case "favoritar": {
      e.preventDefault();
      const add = alternarFavorito(id);
      document.querySelectorAll(`[data-acao="favoritar"][data-id="${id}"]`).forEach(b => { b.classList.toggle("ativo", add); b.setAttribute("aria-pressed", add); });
      toast(add ? "Adicionado aos favoritos." : "Removido dos favoritos.", add ? "sucesso" : "info");
      document.dispatchEvent(new CustomEvent("favoritos-alterados"));
      break;
    }
    case "comparar": {
      if (el.tagName === "INPUT") { if (!alternarComparar(id)) el.checked = false; }
      else { e.preventDefault(); if (alternarComparar(id)) toast(getComparar().includes(id) ? "Adicionado ao comparador." : "Removido do comparador.", "info"); }
      break;
    }
    case "comparar-remover": alternarComparar(id); document.dispatchEvent(new CustomEvent("comparar-alterado")); break;
    case "comparar-limpar": DB.set("comparar", []); renderBarraComparar(); document.dispatchEvent(new CustomEvent("comparar-alterado")); break;
    case "avise-me": avisoChegada(getProdutoPorId(id)); break;
    case "abrir-minicarrinho": abrirMiniCarrinho(); break;
    case "abrir-menu-mobile": abrirGaveta("menu-mobile"); break;
    case "fechar-gaveta": fecharGaveta(el.closest(".gaveta")); break;
    case "abrir-busca": document.getElementById("busca-form").classList.add("busca--aberta"); document.body.classList.add("sem-rolagem"); setTimeout(() => document.getElementById("busca-campo").focus(), 50); break;
    case "fechar-busca": document.getElementById("busca-form").classList.remove("busca--aberta"); document.body.classList.remove("sem-rolagem"); break;
    case "mega-menu": {
      const mm = document.getElementById("mega-menu"); const aberto = !mm.hidden;
      mm.hidden = aberto; el.setAttribute("aria-expanded", !aberto);
      break;
    }
    case "sair": e.preventDefault(); logout(); break;
    case "copiar": {
      const t = el.dataset.texto;
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast(`Código ${t} copiado!`)).catch(() => toast(`Código: ${t}`, "info"));
      break;
    }
    case "abrir-gaveta": abrirGaveta(el.dataset.alvo); break;
  }
});
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  document.querySelectorAll(".gaveta.aberta").forEach(g => fecharGaveta(g));
  const mm = document.getElementById("mega-menu"); if (mm && !mm.hidden) { mm.hidden = true; document.querySelector('[data-acao="mega-menu"]').setAttribute("aria-expanded", "false"); }
  const bf = document.getElementById("busca-form"); if (bf && bf.classList.contains("busca--aberta")) { bf.classList.remove("busca--aberta"); document.body.classList.remove("sem-rolagem"); }
});
document.addEventListener("click", e => {
  const mm = document.getElementById("mega-menu");
  if (mm && !mm.hidden && !e.target.closest(".barra-categorias")) { mm.hidden = true; document.querySelector('[data-acao="mega-menu"]').setAttribute("aria-expanded", "false"); }
});

/* =========================================================================
   BANNER DE COOKIES (LGPD)
   ========================================================================= */
function iniciarCookies() {
  if (DB.get("cookies")) return;
  const el = document.createElement("div");
  el.className = "cookies"; el.setAttribute("role", "region"); el.setAttribute("aria-label", "Aviso de cookies");
  el.innerHTML = `<div class="cookies__texto"><i data-lucide="cookie"></i><p>Usamos cookies essenciais para o site funcionar e, com sua permissão, cookies de desempenho e marketing para melhorar sua experiência. <a href="${pagina("contato.html#privacidade")}">Saiba mais</a>.</p></div>
    <div class="cookies__acoes"><button class="btn btn-contorno btn-sm" data-c="personalizar">Personalizar</button><button class="btn btn-contorno btn-sm" data-c="recusar">Recusar não essenciais</button><button class="btn btn-primario btn-sm" data-c="aceitar">Aceitar todos</button></div>`;
  document.body.appendChild(el); icones();
  const salvar = pref => { DB.set("cookies", Object.assign({ essenciais: true, data: new Date().toISOString() }, pref)); el.remove(); toast("Preferências de cookies salvas.", "info"); };
  el.addEventListener("click", e => {
    const b = e.target.closest("[data-c]"); if (!b) return;
    if (b.dataset.c === "aceitar") salvar({ desempenho: true, marketing: true });
    if (b.dataset.c === "recusar") salvar({ desempenho: false, marketing: false });
    if (b.dataset.c === "personalizar") abrirModal({
      titulo: "Preferências de cookies",
      html: `<label class="check"><input type="checkbox" checked disabled> <span><strong>Essenciais</strong> — necessários para sacola, login e segurança.</span></label>
        <label class="check"><input type="checkbox" id="ck-desempenho"> <span><strong>Desempenho</strong> — nos ajudam a entender como o site é usado.</span></label>
        <label class="check"><input type="checkbox" id="ck-marketing"> <span><strong>Marketing</strong> — ofertas personalizadas.</span></label>`,
      acoes: [{ texto: "Salvar preferências", classe: "btn-primario", acao: f => { salvar({ desempenho: document.getElementById("ck-desempenho").checked, marketing: document.getElementById("ck-marketing").checked }); f(); } }]
    });
  });
}

/* =========================================================================
   LAYOUT DOS PAINÉIS INTERNOS (cliente, atendente, administrador)
   ========================================================================= */
const MENUS_PAINEL = {
  cliente: [
    ["layout-dashboard", "Visão geral", "cliente.html"], ["package", "Meus pedidos", "meus-pedidos.html"], ["heart", "Meus favoritos", "favoritos.html"],
    ["shopping-bag", "Minha sacola", "carrinho.html"], ["calendar-heart", "Amostras e consultorias", "minhas-amostras.html"], ["gem", "Fidelidade e cupons", "fidelidade.html"],
    ["sparkles", "Meu perfil olfativo", "perfil-cliente.html?tab=olfativo"], ["map-pin", "Endereços", "perfil-cliente.html?tab=enderecos"], ["store", "Lojas", "lojas.html"],
    ["user", "Meu perfil", "perfil-cliente.html"], ["life-buoy", "Ajuda e suporte", "contato.html"]
  ],
  atendente: [
    ["layout-dashboard", "Dashboard", "atendente.html"], ["search", "Buscar cliente", "buscar-cliente.html"], ["clipboard-list", "Atendimentos e vendas", "atendimento.html"],
    ["shopping-cart", "Carrinhos abandonados", "atendente.html?secao=carrinhos"], ["calendar-days", "Agenda de consultorias", "agenda.html"], ["package-check", "Retiradas na loja", "agenda.html?tab=retiradas"],
    ["boxes", "Estoque", "estoque.html"], ["trending-up", "Minhas vendas", "atendimento.html?tab=vendas"], ["route", "Jornada de compra", "jornada.html"],
    ["bell", "Notificações", "atendente.html?secao=notificacoes"], ["user", "Meu perfil", "atendente.html?secao=perfil"]
  ],
  administrador: [
    ["layout-dashboard", "Visão geral", "administrador.html"], ["boxes", "Produtos e estoque", "estoque.html"], ["tags", "Categorias e marcas", "administrador.html?secao=categorias"],
    ["ticket-percent", "Cupons e promoções", "cupons.html"], ["image", "Banners da home", "cupons.html?tab=banners"], ["users", "Atendentes", "atendentes.html"],
    ["store", "Unidades/lojas", "unidades.html"], ["contact", "Clientes", "administrador.html?secao=clientes"], ["package", "Pedidos", "administrador.html?secao=pedidos"],
    ["route", "Jornada de compra", "jornada.html"], ["bar-chart-3", "Relatórios", "relatorios.html"], ["scroll-text", "Auditoria", "seguranca.html"],
    ["shield-check", "Segurança", "seguranca.html?tab=permissoes"], ["settings", "Configurações", "administrador.html?secao=configuracoes"]
  ]
};
const ROTULO_PERFIL = { cliente: "Área da cliente", atendente: "Consultora de beleza", administrador: "Administração" };

function montarPainel() {
  const app = document.getElementById("painel-app"); if (!app) return;
  const s = getSessao(); if (!s) return;
  const atual = location.pathname.split("/").pop() + location.search;
  const menu = MENUS_PAINEL[s.perfil];
  // item ativo: correspondência exata; senão, mesma página sem parâmetros
  let ativo = menu.find(m => m[2] === atual) || menu.find(m => m[2] === location.pathname.split("/").pop());
  const destinoNotif = s.perfil === "cliente" ? s.id : s.perfil === "atendente" ? s.id : "adm";
  const notifs = getNotificacoes(destinoNotif);
  const naoLidas = notifs.filter(n => !n.lida).length;
  const loja = s.lojaId ? getLojaPorId(s.lojaId) : null;
  const main = document.getElementById("conteudo");
  app.className = "painel";
  app.innerHTML = `
    <aside class="painel__lateral" id="painel-lateral" aria-label="Menu da área interna">
      <div class="painel__logo">${logoHTML("clara")}<span class="painel__perfil">${ROTULO_PERFIL[s.perfil]}</span></div>
      <nav><ul class="painel__menu">
        ${menu.map(m => `<li><a href="${m[2]}" ${m === ativo ? 'class="ativo" aria-current="page"' : ""}><i data-lucide="${m[0]}"></i><span>${m[1]}</span></a></li>`).join("")}
        <li><a href="#" data-acao="sair"><i data-lucide="log-out"></i><span>Sair</span></a></li>
      </ul></nav>
      <div class="painel__usuario"><span class="avatar">${iniciais(s.nome)}</span><div><strong>${escapeHTML(s.nome)}</strong><small>${loja ? escapeHTML(loja.nome) : ROTULO_PERFIL[s.perfil]}</small></div></div>
    </aside>
    <div class="painel__fundo-mobile" id="painel-fundo"></div>
    <div class="painel__corpo">
      <header class="painel__topo">
        <button class="btn-icone painel__toggle" id="painel-toggle" aria-label="Abrir menu" aria-controls="painel-lateral" aria-expanded="false"><i data-lucide="menu"></i></button>
        <div class="painel__titulo"><p class="pretitulo">${ROTULO_PERFIL[s.perfil]}</p><h1 id="titulo-pagina">${ativo ? ativo[1] : document.title.split("|")[0].trim()}</h1></div>
        <div class="painel__topo-acoes">
          <a class="btn btn-contorno btn-sm painel__ver-loja" href="${url("index.html")}"><i data-lucide="store"></i> Ver loja</a>
          <div class="notificacoes">
            <button class="btn-icone" id="btn-notif" aria-label="Notificações (${naoLidas} não lidas)" aria-expanded="false" aria-controls="lista-notif"><i data-lucide="bell"></i>${naoLidas ? `<span class="contador">${naoLidas}</span>` : ""}</button>
            <div class="notificacoes__lista" id="lista-notif" hidden>
              <div class="notificacoes__topo"><strong>Notificações</strong><button class="link-btn" id="notif-lidas">Marcar como lidas</button></div>
              ${notifs.length ? notifs.slice(0, 6).map(n => `<a href="${n.link || "#"}" class="notificacoes__item${n.lida ? "" : " nao-lida"}"><i data-lucide="bell-ring"></i><span>${escapeHTML(n.texto)}<small>${dataHoraBR(n.data)}</small></span></a>`).join("") : `<p class="texto-suave notificacoes__vazio">Nenhuma notificação.</p>`}
            </div>
          </div>
          <span class="avatar avatar--sm" title="${escapeHTML(s.nome)}">${iniciais(s.nome)}</span>
        </div>
      </header>
    </div>`;
  app.querySelector(".painel__corpo").appendChild(main);
  main.classList.add("painel__conteudo");
  // menu lateral no celular
  const lateral = document.getElementById("painel-lateral"), fundo = document.getElementById("painel-fundo"), tg = document.getElementById("painel-toggle");
  const alternar = abrir => { lateral.classList.toggle("aberto", abrir); fundo.classList.toggle("ativo", abrir); tg.setAttribute("aria-expanded", abrir); };
  tg.addEventListener("click", () => alternar(!lateral.classList.contains("aberto")));
  fundo.addEventListener("click", () => alternar(false));
  // notificações
  const bn = document.getElementById("btn-notif"), ln = document.getElementById("lista-notif");
  bn.addEventListener("click", e => { e.stopPropagation(); ln.hidden = !ln.hidden; bn.setAttribute("aria-expanded", !ln.hidden); });
  document.addEventListener("click", e => { if (!e.target.closest(".notificacoes")) ln.hidden = true; });
  document.getElementById("notif-lidas").addEventListener("click", () => { marcarNotificacoesLidas(destinoNotif); ln.querySelectorAll(".nao-lida").forEach(x => x.classList.remove("nao-lida")); const c = bn.querySelector(".contador"); c && c.remove(); toast("Notificações marcadas como lidas.", "info"); });
}
function definirTituloPainel(t) { const h = document.getElementById("titulo-pagina"); if (h) h.textContent = t; }

/* ---------- Tela de carregamento (uma vez por sessão do navegador) ------- */
function telaCarregamento() {
  let visto = false;
  try { visto = sessionStorage.getItem("carregou"); sessionStorage.setItem("carregou", "1"); } catch (e) {}
  if (visto) return;
  const el = document.createElement("div");
  el.className = "carregando"; el.setAttribute("aria-hidden", "true");
  el.innerHTML = `<div class="carregando__inner">${logoHTML("escura", false)}<span class="carregando__linha"></span></div>`;
  document.body.appendChild(el);
  setTimeout(() => { el.classList.add("sumindo"); setTimeout(() => el.remove(), 500); }, 900);
}

/* ---------- Animação suave ao rolar -------------------------------------- */
function iniciarRevelar() {
  const els = document.querySelectorAll(".revelar:not(.visivel)");
  if (!("IntersectionObserver" in window)) { els.forEach(e => e.classList.add("visivel")); return; }
  const io = new IntersectionObserver(ent => ent.forEach(x => { if (x.isIntersecting) { x.target.classList.add("visivel"); io.unobserve(x.target); } }), { threshold: 0.08 });
  els.forEach(e => io.observe(e));
}

/* ---------- Tabelas responsivas: copia o cabeçalho para data-label -------- */
function tabelasResponsivas(escopo = document) {
  escopo.querySelectorAll("table.tabela").forEach(t => {
    const cab = [...t.querySelectorAll("thead th")].map(th => th.textContent.trim());
    t.querySelectorAll("tbody tr").forEach(tr => [...tr.children].forEach((td, i) => { if (cab[i]) td.setAttribute("data-label", cab[i]); }));
  });
}

/* =========================================================================
   INICIALIZAÇÃO GLOBAL
   ========================================================================= */
document.addEventListener("DOMContentLoaded", () => {
  if (window.ACESSO_NEGADO) return;
  // Título da aba com o nome da marca vindo do config.js
  document.title = document.title.replace(/Nome da Marca/g, CONFIG.BRAND_NAME);
  document.querySelectorAll("[data-brand]").forEach(e => (e.textContent = CONFIG.BRAND_NAME));
  document.querySelectorAll("[data-slogan]").forEach(e => (e.textContent = CONFIG.SLOGAN));
  document.querySelectorAll("[data-logo]").forEach(e => (e.innerHTML = logoHTML(e.dataset.logo || "escura")));
  // Ilustrações de produtos em blocos estáticos (banners promocionais, login etc.)
  document.querySelectorAll("[data-produtos-img]").forEach(el => {
    el.innerHTML = el.dataset.produtosImg.split(",").map(id => getProdutoPorId(id.trim())).filter(Boolean)
      .map(p => `<img src="${imagemProduto(p, { transparente: true })}" alt="">`).join("");
  });
  const layout = document.body.dataset.layout;
  if (layout === "loja") { renderCabecalho(); renderRodape(); renderBarraComparar(); telaCarregamento(); }
  if (layout === "painel") montarPainel();
  atualizarContadores();
  iniciarCookies();
  icones();
  setTimeout(() => { iniciarRevelar(); tabelasResponsivas(); icones(); }, 0);
});
