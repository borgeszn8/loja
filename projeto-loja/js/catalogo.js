/* =========================================================================
   catalogo.js — Catálogo, categoria, marcas, marca, lançamentos, ofertas
   e kits/presentes. Busca, filtros e ordenação refletidos na URL.
   ========================================================================= */

const FAMILIAS = ["floral", "frutado", "amadeirado", "oriental/âmbar", "cítrico", "gourmand", "aquático"];
const CONCENTRACOES = ["Parfum", "Eau de Parfum", "Eau de Toilette", "Body Splash", "Colônia"];
const OCASIOES = { dia: "Dia", noite: "Noite", trabalho: "Trabalho", encontro: "Encontro", verao: "Verão", inverno: "Inverno" };
const RITUAIS = { manha: "Rotina da manhã", noite: "Rotina da noite", autocuidado: "Autocuidado", "dia-a-dia": "Perfume para o dia a dia" };
const ORDENS = { relevancia: "Relevância", vendidos: "Mais vendidos", "menor-preco": "Menor preço", "maior-preco": "Maior preço", lancamentos: "Lançamentos", avaliados: "Melhor avaliados", desconto: "Maior desconto" };
const POR_PAGINA = 12;

/** Lê os filtros da URL (permite compartilhar o link) */
function lerFiltros() {
  const p = new URLSearchParams(location.search);
  const lista = k => (p.get(k) ? p.get(k).split(",") : []);
  return {
    q: p.get("q") || "", cat: lista("cat"), sub: lista("sub"), marca: lista("marca"), linha: lista("linha"),
    familia: lista("familia"), conc: lista("conc"), volume: lista("volume"), publico: lista("publico"), pele: lista("pele"),
    selo: lista("selo"), ocasiao: lista("ocasiao"), ritual: p.get("ritual") || "", estoque: p.get("estoque") || "", loja: p.get("loja") || "",
    min: +p.get("min") || 0, max: +p.get("max") || 0, nota: +p.get("nota") || 0, ordem: p.get("ordem") || "relevancia", pag: +p.get("pag") || 1, vista: p.get("vista") || "grade"
  };
}
function gravarFiltros(f, manterPagina = false) {
  const p = new URLSearchParams();
  Object.entries(f).forEach(([k, v]) => {
    if (k === "pag" && (!manterPagina || v <= 1)) return;
    if (Array.isArray(v)) { if (v.length) p.set(k, v.join(",")); }
    else if (v && !(k === "ordem" && v === "relevancia") && !(k === "vista" && v === "grade")) p.set(k, v);
  });
  history.replaceState(null, "", location.pathname + (p.toString() ? "?" + p : ""));
}

/** Aplica os filtros sobre a lista de produtos */
function filtrarProdutos(lista, f) {
  const t = f.q.toLowerCase().trim();
  let r = lista.filter(p => {
    const marca = getMarcaPorId(p.marca) || {};
    if (t && !(p.nome + " " + marca.nome + " " + p.linha + " " + p.categoria + " " + (p.familia || "") + " " + (p.notas ? Object.values(p.notas).join(" ") : "")).toLowerCase().includes(t)) return false;
    if (f.cat.length && !f.cat.includes(p.categoria)) return false;
    if (f.sub.length && !f.sub.includes(p.subcategoria)) return false;
    if (f.marca.length && !f.marca.includes(p.marca)) return false;
    if (f.linha.length && !f.linha.includes(p.linha)) return false;
    if (f.familia.length && !f.familia.includes(p.familia)) return false;
    if (f.conc.length && !f.conc.includes(p.concentracao)) return false;
    if (f.volume.length && !p.variacoes.some(v => f.volume.includes(v.rotulo))) return false;
    if (f.publico.length && !f.publico.includes(p.publico)) return false;
    if (f.pele.length && !p.tipoPele.some(x => f.pele.includes(x))) return false;
    if (f.selo.length && !f.selo.every(s => p.selos.includes(s))) return false;
    if (f.ocasiao.length && !p.ocasioes.some(o => f.ocasiao.includes(o))) return false;
    if (f.ritual && !p.rituais.includes(f.ritual)) return false;
    if (f.estoque === "sim" && produtoEsgotado(p)) return false;
    if (f.loja && estoqueTotal(p, f.loja) === 0) return false;
    const preco = precoBase(p).preco;
    if (f.min && preco < f.min) return false;
    if (f.max && preco > f.max) return false;
    if (f.nota && p.avaliacao < f.nota) return false;
    return true;
  });
  const desc = p => { const v = precoBase(p); return v.precoAntigo ? 1 - v.preco / v.precoAntigo : 0; };
  const ord = {
    vendidos: (a, b) => b.vendidos - a.vendidos, "menor-preco": (a, b) => precoBase(a).preco - precoBase(b).preco,
    "maior-preco": (a, b) => precoBase(b).preco - precoBase(a).preco, lancamentos: (a, b) => new Date(b.criadoEm) - new Date(a.criadoEm),
    avaliados: (a, b) => b.avaliacao - a.avaliacao || b.numAvaliacoes - a.numAvaliacoes, desconto: (a, b) => desc(b) - desc(a),
    relevancia: (a, b) => (b.destaque - a.destaque) || (produtoEsgotado(a) - produtoEsgotado(b)) || b.vendidos - a.vendidos
  }[f.ordem];
  if (ord) r.sort(ord);
  return r;
}

/* =========================================================================
   Componente de listagem com filtros (usado por várias páginas)
   opts.base: produtos de partida; opts.ocultar: filtros que não fazem sentido
   ========================================================================= */
function montarListagem(opts = {}) {
  const alvo = document.getElementById("listagem"); if (!alvo) return;
  const base = opts.base || getProdutos();
  let f = Object.assign(lerFiltros(), opts.fixos || {});
  const ocultar = opts.ocultar || [];
  const precoMax = Math.ceil(Math.max(...base.map(p => precoBase(p).preco), 100) / 50) * 50;

  alvo.innerHTML = `
  <div class="catalogo">
    <aside class="filtros gaveta-mobile" id="filtros" aria-label="Filtros">
      <div class="filtros__topo"><h2 class="h3"><i data-lucide="sliders-horizontal"></i> Filtrar</h2><button class="btn-icone filtros__fechar" id="fechar-filtros" aria-label="Fechar filtros"><i data-lucide="x"></i></button></div>
      <form id="form-filtros" class="filtros__form"></form>
      <div class="filtros__rodape"><button class="btn btn-contorno btn-sm" id="limpar-filtros-2" type="button">Limpar</button><button class="btn btn-primario btn-sm" id="ver-resultados" type="button">Ver resultados</button></div>
    </aside>
    <div class="filtros__fundo" id="filtros-fundo"></div>
    <div class="catalogo__conteudo">
      <div class="catalogo__barra">
        <button class="btn btn-contorno btn-sm catalogo__btn-filtros" id="abrir-filtros" aria-controls="filtros"><i data-lucide="sliders-horizontal"></i> Filtros <span id="n-filtros"></span></button>
        <p class="catalogo__contador" id="contador" aria-live="polite"></p>
        <div class="catalogo__controles">
          <label for="ordem" class="sr-only">Ordenar por</label>
          <select id="ordem" class="input input--sm">${Object.entries(ORDENS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
          <div class="alternar-vista" role="group" aria-label="Modo de visualização">
            <button class="btn-icone" data-vista="grade" aria-label="Ver em grade"><i data-lucide="layout-grid"></i></button>
            <button class="btn-icone" data-vista="lista" aria-label="Ver em lista"><i data-lucide="list"></i></button>
          </div>
        </div>
      </div>
      <div class="chips-ativos" id="chips"></div>
      <div id="resultado"></div>
      <div class="carregar-mais" id="carregar-mais"></div>
    </div>
  </div>`;

  /* ----- Monta o formulário de filtros com contagem ----- */
  const contar = (campo, valor) => base.filter(p => {
    if (campo === "volume") return p.variacoes.some(v => v.rotulo === valor);
    if (campo === "pele") return p.tipoPele.includes(valor);
    if (campo === "selo") return p.selos.includes(valor);
    if (campo === "ocasiao") return p.ocasioes.includes(valor);
    return p[campo] === valor;
  }).length;
  const grupo = (chave, titulo, opcoes, campoProduto, aberto = false) => {
    if (ocultar.includes(chave)) return "";
    const ops = opcoes.map(([v, r]) => [v, r, contar(campoProduto, v)]).filter(o => o[2] > 0);
    if (!ops.length) return "";
    return `<details class="filtro" ${aberto || f[chave].length ? "open" : ""}><summary>${titulo}${f[chave].length ? ` <span class="badge badge--rose">${f[chave].length}</span>` : ""}</summary>
      <div class="filtro__ops">${ops.map(([v, r, n]) => `<label class="check"><input type="checkbox" name="${chave}" value="${escapeHTML(v)}" ${f[chave].includes(v) ? "checked" : ""}><span>${escapeHTML(r)} <small>(${n})</small></span></label>`).join("")}</div></details>`;
  };
  const cats = getCategorias(), marcas = getMarcas();
  const linhas = [...new Set(base.map(p => p.linha))].sort();
  const volumes = [...new Set(base.flatMap(p => p.tipoVariacao === "volume" ? p.variacoes.map(v => v.rotulo) : []))].sort((a, b) => parseFloat(a) - parseFloat(b));
  const subs = [...new Set(base.map(p => p.subcategoria))];
  const peles = [...new Set(base.flatMap(p => p.tipoPele))];
  const form = document.getElementById("form-filtros");
  form.innerHTML = `
    ${grupo("cat", "Categoria", cats.map(c => [c.id, c.nome]), "categoria", true)}
    ${grupo("sub", "Subcategoria", subs.map(s => [s, s]), "subcategoria", !!opts.subAberto)}
    ${grupo("marca", "Marca", marcas.map(m => [m.id, m.nome]), "marca")}
    ${grupo("linha", "Linha / coleção", linhas.map(l => [l, l]), "linha")}
    <details class="filtro" open><summary>Faixa de preço</summary>
      <div class="filtro__preco">
        <label for="f-max" class="sr-only">Preço máximo</label>
        <input type="range" id="f-max" min="0" max="${precoMax}" step="10" value="${f.max || precoMax}">
        <div class="filtro__preco-valores"><span>${moeda(0)}</span><output id="f-max-out">até ${moeda(f.max || precoMax)}</output></div>
      </div></details>
    ${grupo("familia", "Família olfativa", FAMILIAS.map(x => [x, x[0].toUpperCase() + x.slice(1)]), "familia")}
    ${grupo("conc", "Concentração", CONCENTRACOES.map(x => [x, x]), "concentracao")}
    ${grupo("volume", "Volume (ml/g)", volumes.map(x => [x, x]), "volume")}
    ${grupo("publico", "Público", [["feminino", "Feminino"], ["masculino", "Masculino"], ["unissex", "Unissex"]], "publico")}
    ${grupo("pele", "Tipo de pele", peles.map(x => [x, x[0].toUpperCase() + x.slice(1)]), "pele")}
    ${grupo("selo", "Selos", [["vegano", "Vegano"], ["cruelty-free", "Cruelty free"], ["importado", "Importado"], ["nacional", "Nacional"], ["lancamento", "Lançamento"], ["oferta", "Em oferta"]], "selo")}
    ${grupo("ocasiao", "Ocasião", Object.entries(OCASIOES), "ocasiao")}
    <details class="filtro" ${f.estoque || f.loja ? "open" : ""}><summary>Disponibilidade</summary><div class="filtro__ops">
      <label class="check"><input type="checkbox" name="estoque" value="sim" ${f.estoque ? "checked" : ""}><span>Somente em estoque</span></label>
      <div class="campo"><label for="f-loja">Disponível na loja</label><select id="f-loja" name="loja"><option value="">Qualquer loja / site</option>${getLojas(true).map(l => `<option value="${l.id}" ${f.loja === l.id ? "selected" : ""}>${escapeHTML(l.nome)}</option>`).join("")}</select></div>
    </div></details>
    <details class="filtro" ${f.nota ? "open" : ""}><summary>Avaliação mínima</summary><div class="filtro__ops">
      ${[4.5, 4, 3].map(n => `<label class="check"><input type="radio" name="nota" value="${n}" ${f.nota === n ? "checked" : ""}><span>${estrelas(n)} ${String(n).replace(".", ",")} ou mais</span></label>`).join("")}
      <label class="check"><input type="radio" name="nota" value="0" ${!f.nota ? "checked" : ""}><span>Qualquer avaliação</span></label>
    </div></details>
    <button type="button" class="btn btn-claro btn-sm btn-bloco" id="limpar-filtros">Limpar filtros</button>`;

  /* ----- Renderiza resultados ----- */
  const desenhar = () => {
    const todos = filtrarProdutos(base, f);
    const exibidos = todos.slice(0, f.pag * POR_PAGINA);
    document.getElementById("contador").innerHTML = `<strong>${todos.length}</strong> produto${todos.length === 1 ? "" : "s"}${f.q ? ` para “${escapeHTML(f.q)}”` : ""}`;
    document.getElementById("ordem").value = f.ordem;
    document.querySelectorAll("[data-vista]").forEach(b => b.classList.toggle("ativo", b.dataset.vista === f.vista));
    // chips dos filtros ativos
    const nomes = { cat: id => (getCategoriaPorId(id) || {}).nome, marca: id => (getMarcaPorId(id) || {}).nome, ocasiao: id => OCASIOES[id], selo: id => ROTULO_SELO[id] };
    const chips = [];
    if (f.q) chips.push(["q", f.q, `Busca: ${f.q}`]);
    ["cat", "sub", "marca", "linha", "familia", "conc", "volume", "publico", "pele", "selo", "ocasiao"].forEach(k => { if (!(opts.fixos && opts.fixos[k])) f[k].forEach(v => chips.push([k, v, (nomes[k] ? nomes[k](v) : v) || v])); });
    if (f.ritual) chips.push(["ritual", f.ritual, RITUAIS[f.ritual]]);
    if (f.max) chips.push(["max", f.max, `Até ${moeda(f.max)}`]);
    if (f.nota) chips.push(["nota", f.nota, `${String(f.nota).replace(".", ",")}★ ou mais`]);
    if (f.estoque) chips.push(["estoque", "sim", "Em estoque"]);
    if (f.loja) chips.push(["loja", f.loja, "Na " + getLojaPorId(f.loja).nome]);
    document.getElementById("chips").innerHTML = chips.length ? chips.map(([k, v, r]) => `<button class="chip chip--remover" data-rm="${k}" data-v="${escapeHTML(v)}" aria-label="Remover filtro ${escapeHTML(r)}">${escapeHTML(r)}</button>`).join("") + `<button class="link-btn" data-rm="tudo">Limpar filtros</button>` : "";
    document.getElementById("n-filtros").textContent = chips.length ? `(${chips.length})` : "";
    const res = document.getElementById("resultado");
    if (!todos.length) {
      const sugestoes = getProdutos().sort((a, b) => b.vendidos - a.vendidos).slice(0, 4);
      res.innerHTML = estadoVazio("search-x", "Nenhum produto encontrado", "Tente remover alguns filtros, buscar por outro termo (ex.: “floral”, “vanilla”, “kit”) ou veja os mais vendidos abaixo.", `<button class="btn btn-primario" data-rm="tudo">Limpar filtros</button>`) +
        `<h3 class="mt-2">Mais vendidos</h3><div class="grade-produtos">${sugestoes.map(p => cardProduto(p)).join("")}</div>`;
    } else res.innerHTML = `<div class="grade-produtos${f.vista === "lista" ? " grade-produtos--lista" : ""}">${exibidos.map(p => cardProduto(p, { lista: f.vista === "lista", detalhes: true })).join("")}</div>`;
    document.getElementById("carregar-mais").innerHTML = exibidos.length < todos.length
      ? `<p class="texto-suave">Mostrando ${exibidos.length} de ${todos.length}</p><div class="progresso"><span style="width:${(exibidos.length / todos.length) * 100}%"></span></div><button class="btn btn-contorno" id="btn-mais">Carregar mais</button>` : "";
    gravarFiltros(f, true);
    icones();
  };

  /* ----- Eventos ----- */
  form.addEventListener("change", e => {
    const el = e.target;
    if (el.type === "checkbox" && el.name !== "estoque") f[el.name] = [...form.querySelectorAll(`input[name="${el.name}"]:checked`)].map(i => i.value);
    if (el.name === "estoque") f.estoque = el.checked ? "sim" : "";
    if (el.name === "loja") f.loja = el.value;
    if (el.name === "nota") f.nota = +el.value;
    f.pag = 1; desenhar();
  });
  const rng = document.getElementById("f-max");
  rng.addEventListener("input", () => (document.getElementById("f-max-out").textContent = "até " + moeda(rng.value)));
  rng.addEventListener("change", () => { f.max = +rng.value >= precoMax ? 0 : +rng.value; f.pag = 1; desenhar(); });
  document.getElementById("ordem").addEventListener("change", e => { f.ordem = e.target.value; desenhar(); });
  document.querySelectorAll("[data-vista]").forEach(b => b.addEventListener("click", () => { f.vista = b.dataset.vista; desenhar(); }));
  const limpar = () => { f = Object.assign(lerFiltrosVazios(), opts.fixos || {}, { ordem: f.ordem, vista: f.vista }); gravarFiltros(f); montarListagem(opts); };
  alvo.addEventListener("click", e => {
    const rm = e.target.closest("[data-rm]");
    if (rm) {
      const k = rm.dataset.rm, v = rm.dataset.v;
      if (k === "tudo") return limpar();
      if (Array.isArray(f[k])) f[k] = f[k].filter(x => x !== v); else f[k] = typeof f[k] === "number" ? 0 : "";
      if (k === "q") { const bc = document.getElementById("busca-campo"); if (bc) bc.value = ""; }
      gravarFiltros(f); return montarListagem(opts);
    }
    if (e.target.closest("#btn-mais")) { f.pag++; desenhar(); }
  });
  document.getElementById("limpar-filtros").addEventListener("click", limpar);
  document.getElementById("limpar-filtros-2").addEventListener("click", limpar);
  // gaveta de filtros no celular
  const painel = document.getElementById("filtros"), fundo = document.getElementById("filtros-fundo");
  const alternar = abrir => { painel.classList.toggle("aberto", abrir); fundo.classList.toggle("ativo", abrir); document.body.classList.toggle("sem-rolagem", abrir); if (abrir) setTimeout(() => document.getElementById("fechar-filtros").focus(), 50); };
  document.getElementById("abrir-filtros").addEventListener("click", () => alternar(true));
  document.getElementById("fechar-filtros").addEventListener("click", () => alternar(false));
  document.getElementById("ver-resultados").addEventListener("click", () => alternar(false));
  fundo.addEventListener("click", () => alternar(false));
  desenhar();
}
function lerFiltrosVazios() { return { q: "", cat: [], sub: [], marca: [], linha: [], familia: [], conc: [], volume: [], publico: [], pele: [], selo: [], ocasiao: [], ritual: "", estoque: "", loja: "", min: 0, max: 0, nota: 0, ordem: "relevancia", pag: 1, vista: "grade" }; }

/* =========================================================================
   PÁGINAS
   ========================================================================= */
document.addEventListener("DOMContentLoaded", () => {
  if (window.ACESSO_NEGADO) return;
  const page = document.body.dataset.page;
  const acoes = { catalogo: paginaCatalogo, categoria: paginaCategoria, marcas: paginaMarcas, marca: paginaMarca, lancamentos: paginaLancamentos, ofertas: paginaOfertas, kits: paginaKits };
  if (acoes[page]) { acoes[page](); icones(); }
});

function faixa(titulo, texto, migalhas = []) {
  const el = document.getElementById("faixa"); if (!el) return;
  el.innerHTML = `<div class="container">
    <nav class="migalhas" aria-label="Você está em"><a href="${url("index.html")}">Início</a>${migalhas.map(([t, h]) => `<span aria-hidden="true">›</span>${h ? `<a href="${h}">${t}</a>` : `<span aria-current="page">${t}</span>`}`).join("")}</nav>
    <h1>${titulo}</h1>${texto ? `<p>${texto}</p>` : ""}</div>`;
}

function paginaCatalogo() {
  const f = lerFiltros();
  const titulo = f.q ? `Resultados para “${escapeHTML(f.q)}”` : f.ritual ? RITUAIS[f.ritual] : "Todos os produtos";
  faixa(titulo, f.ritual ? "Produtos selecionados para este ritual de beleza." : "Perfumes, body splashes, hidratantes, skincare, maquiagem, kits e acessórios.", [["Catálogo", null]]);
  montarListagem({});
}

function paginaCategoria() {
  const id = param("cat") ? param("cat").split(",")[0] : "perfumes";
  const cat = getCategoriaPorId(id) || getCategorias()[0];
  document.title = `${cat.nome} | ${CONFIG.BRAND_NAME}`;
  const exemplos = getProdutos().filter(p => p.categoria === cat.id).slice(0, 3);
  document.getElementById("faixa").innerHTML = `
    <div class="banner-categoria">
      <div class="container banner-categoria__inner">
        <div>
          <nav class="migalhas migalhas--clara" aria-label="Você está em"><a href="${url("index.html")}">Início</a><span aria-hidden="true">›</span><a href="catalogo.html">Catálogo</a><span aria-hidden="true">›</span><span aria-current="page">${cat.nome}</span></nav>
          <h1>${cat.nome} <em>— ${cat.subtitulo}</em></h1>
          <p>${cat.descricao}</p>
          <div class="chips-sub" role="group" aria-label="Subcategorias">
            <a class="chip${!param("sub") ? " ativo" : ""}" href="categoria.html?cat=${cat.id}">Todas</a>
            ${cat.subcategorias.map(s => `<a class="chip${param("sub") === s ? " ativo" : ""}" href="categoria.html?cat=${cat.id}&sub=${encodeURIComponent(s)}">${s}</a>`).join("")}
          </div>
        </div>
        <div class="banner-categoria__imgs" aria-hidden="true">${exemplos.map(p => `<img src="${imagemProduto(p, { transparente: true })}" alt="">`).join("")}</div>
      </div>
    </div>`;
  montarListagem({ base: getProdutos().filter(p => p.categoria === cat.id), fixos: { cat: [cat.id] }, ocultar: ["cat"], subAberto: true });
}

function paginaMarcas() {
  faixa("Todas as marcas", "Marcas fictícias usadas no protótipo — as marcas reais dependem das autorizações de revenda (AINDA EM DEFINIÇÃO).", [["Marcas", null]]);
  const marcas = getMarcas().slice().sort((a, b) => a.nome.localeCompare(b.nome));
  const letras = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  const comMarca = new Set(marcas.map(m => m.nome[0].toUpperCase()));
  const alvo = document.getElementById("listagem");
  const desenhar = letra => {
    const lista = letra ? marcas.filter(m => m.nome[0].toUpperCase() === letra) : marcas;
    alvo.querySelector("#grade-marcas").innerHTML = lista.map(m => {
      const n = getProdutos().filter(p => p.marca === m.id).length;
      return `<a class="marca-card revelar visivel" href="marca.html?id=${m.id}"><span class="marca-circulo__logo">${escapeHTML(m.sigla)}</span><strong>${escapeHTML(m.nome)}</strong><small>${escapeHTML(m.origem)} • ${n} produtos</small></a>`;
    }).join("");
    alvo.querySelectorAll("[data-letra]").forEach(b => b.classList.toggle("ativo", b.dataset.letra === (letra || "")));
  };
  alvo.innerHTML = `<nav class="az" aria-label="Filtrar marcas por letra"><button class="chip ativo" data-letra="">Todas</button>${letras.map(l => `<button class="chip" data-letra="${l}" ${comMarca.has(l) ? "" : "disabled"}>${l}</button>`).join("")}</nav><div class="grade-marcas" id="grade-marcas"></div>`;
  alvo.addEventListener("click", e => { const b = e.target.closest("[data-letra]"); if (b && !b.disabled) desenhar(b.dataset.letra); });
  desenhar("");
}

function paginaMarca() {
  const m = getMarcaPorId(param("id")) || getMarcas()[0];
  document.title = `${m.nome} | ${CONFIG.BRAND_NAME}`;
  const prods = getProdutos().filter(p => p.marca === m.id);
  const linhaAtiva = param("linha") || "";
  document.getElementById("faixa").innerHTML = `
    <div class="banner-marca">
      <div class="container banner-marca__inner">
        <span class="marca-circulo__logo marca-circulo__logo--grande">${escapeHTML(m.sigla)}</span>
        <div>
          <nav class="migalhas migalhas--clara" aria-label="Você está em"><a href="${url("index.html")}">Início</a><span aria-hidden="true">›</span><a href="marcas.html">Marcas</a><span aria-hidden="true">›</span><span aria-current="page">${escapeHTML(m.nome)}</span></nav>
          <p class="pretitulo">${escapeHTML(m.origem)}</p>
          <h1>${escapeHTML(m.nome)}</h1>
          <p>${escapeHTML(m.descricao)}</p>
        </div>
      </div>
    </div>
    <div class="container"><div class="abas abas--marca" role="tablist" aria-label="Linhas e coleções">
      <a class="aba${!linhaAtiva ? " ativa" : ""}" href="marca.html?id=${m.id}" role="tab" aria-selected="${!linhaAtiva}">Todos (${prods.length})</a>
      ${m.linhas.map(l => { const n = prods.filter(p => p.linha === l).length; return n ? `<a class="aba${linhaAtiva === l ? " ativa" : ""}" role="tab" aria-selected="${linhaAtiva === l}" href="marca.html?id=${m.id}&linha=${encodeURIComponent(l)}">${escapeHTML(l)} (${n})</a>` : ""; }).join("")}
    </div></div>`;
  montarListagem({ base: prods, fixos: { marca: [m.id] }, ocultar: ["marca"] });
}

function paginaLancamentos() {
  faixa("Lançamentos", "As novidades que acabaram de chegar: fragrâncias, skincare e maquiagem.", [["Lançamentos", null]]);
  const base = getProdutos().filter(p => p.selos.includes("lancamento"));
  montarListagem({ base, ocultar: ["selo"] });
}

function paginaOfertas() {
  faixa("Ofertas", "Descontos especiais por tempo limitado (ofertas fictícias — condições reais AINDA EM DEFINIÇÃO).", [["Ofertas", null]]);
  const base = getProdutos().filter(p => p.variacoes.some(v => v.precoAntigo));
  if (!param("ordem")) history.replaceState(null, "", "?ordem=desconto");
  montarListagem({ base, ocultar: ["selo"] });
}

/* ---------- Kits prontos + Monte seu kit -------------------------------- */
function paginaKits() {
  faixa("Kits e presentes", "Kits prontos com embalagem especial ou monte o seu com até 4 produtos e ganhe 10% OFF.", [["Kits e presentes", null]]);
  const kits = getProdutos().filter(p => p.categoria === "kits");
  document.getElementById("kits-prontos").innerHTML = kits.map(p => cardProduto(p)).join("");
  const opcoes = getProdutos().filter(p => ["body-splash", "hidratantes", "cremes-manteigas", "esfoliantes", "perfumes"].includes(p.categoria) && !produtoEsgotado(p));
  let sel = [];
  const caixa = document.getElementById("monte-kit");
  const desenhar = () => {
    const prods = sel.map(getProdutoPorId);
    const sub = prods.reduce((t, p) => t + precoBase(p).preco, 0);
    const desc = prods.length >= 2 ? sub * 0.1 : 0;
    caixa.innerHTML = `
      <div class="monte-kit">
        <div class="monte-kit__opcoes">
          <div class="chips-sub" id="kit-filtro">${["todos", "perfumes", "body-splash", "hidratantes", "cremes-manteigas", "esfoliantes"].map(c => `<button class="chip" data-kcat="${c}">${c === "todos" ? "Todos" : getCategoriaPorId(c).nome}</button>`).join("")}</div>
          <div class="monte-kit__grade" id="kit-grade">${opcoes.map(p => `<button class="kit-op${sel.includes(p.id) ? " ativo" : ""}" data-kit="${p.id}" data-cat="${p.categoria}" aria-pressed="${sel.includes(p.id)}"><img src="${imagemProduto(p)}" alt=""><span>${escapeHTML(p.nome)}</span><strong>${moeda(precoBase(p).preco)}</strong></button>`).join("")}</div>
        </div>
        <aside class="card monte-kit__resumo">
          <h3>Seu kit (${sel.length}/4)</h3>
          <div class="kit-caixa">${[0, 1, 2, 3].map(i => prods[i] ? `<img src="${imagemProduto(prods[i], { transparente: true })}" alt="${escapeHTML(prods[i].nome)}">` : `<span class="kit-caixa__vazio"><i data-lucide="plus"></i></span>`).join("")}</div>
          <dl class="totais"><div><dt>Produtos</dt><dd>${moeda(sub)}</dd></div>${desc ? `<div class="desconto"><dt>10% OFF do kit</dt><dd>- ${moeda(desc)}</dd></div>` : ""}<div><dt>Embalagem presente</dt><dd>${moeda(CONFIG.EMBALAGEM_PRESENTE)}</dd></div><div class="total"><dt>Total</dt><dd>${moeda(sub - desc + (sel.length ? CONFIG.EMBALAGEM_PRESENTE : 0))}</dd></div></dl>
          <p class="texto-suave">${sel.length < 2 ? "Escolha pelo menos 2 produtos para ganhar 10% OFF." : textoParcela(sub - desc)}</p>
          <button class="btn btn-primario btn-bloco" id="kit-add" ${sel.length < 2 ? "disabled" : ""}>Adicionar kit à sacola</button>
          <p class="nota-demo">No protótipo, os itens vão para a sacola individualmente com embalagem de presente; o desconto de 10% do kit é ilustrativo (regra AINDA EM DEFINIÇÃO).</p>
        </aside>
      </div>`;
    icones();
  };
  caixa.addEventListener("click", e => {
    const op = e.target.closest("[data-kit]");
    if (op) {
      const id = op.dataset.kit;
      if (sel.includes(id)) sel = sel.filter(x => x !== id);
      else if (sel.length >= 4) return toast("Seu kit pode ter até 4 produtos.", "erro");
      else sel.push(id);
      return desenhar();
    }
    const fc = e.target.closest("[data-kcat]");
    if (fc) { caixa.querySelectorAll("[data-kit]").forEach(b => (b.hidden = fc.dataset.kcat !== "todos" && b.dataset.cat !== fc.dataset.kcat)); caixa.querySelectorAll("[data-kcat]").forEach(b => b.classList.toggle("ativo", b === fc)); }
    if (e.target.closest("#kit-add")) {
      sel.forEach(id => { const p = getProdutoPorId(id); adicionarAoCarrinho(id, p.variacoes[0].id, 1); });
      const ex = getExtras(); ex.presente.ativo = true; setExtras(ex);
      toast("Kit adicionado à sacola com embalagem de presente!");
      sel = []; desenhar(); abrirMiniCarrinho();
    }
  });
  desenhar();
}
