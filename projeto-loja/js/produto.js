/* =========================================================================
   produto.js — Página de detalhes do produto
   Galeria com zoom e tela cheia, variações, quantidade, frete simulado,
   retirada na loja, pirâmide olfativa, abas, avaliações e "compre junto".
   ========================================================================= */

document.addEventListener("DOMContentLoaded", () => {
  if (document.body.dataset.page !== "produto") return;
  const prod = getProdutoPorId(param("id"));
  const app = document.getElementById("produto-app");
  if (!prod || prod.status !== "ativo") {
    app.innerHTML = `<div class="container secao">${estadoVazio("package-x", "Produto não encontrado", "O produto que você procura não está disponível ou o link está incorreto.", `<a class="btn btn-primario" href="catalogo.html">Ver catálogo</a>`)}</div>`;
    icones(); return;
  }
  // histórico "vistos recentemente" (usado em "Quem viu também viu")
  const vistos = DB.get("vistos", []).filter(id => id !== prod.id); vistos.unshift(prod.id); DB.set("vistos", vistos.slice(0, 12));
  prod.vistos++; salvarProduto(prod);
  document.title = `${prod.nome} | ${CONFIG.BRAND_NAME}`;
  renderProduto(prod);
});

function renderProduto(prod) {
  const app = document.getElementById("produto-app");
  const marca = getMarcaPorId(prod.marca);
  const cat = getCategoriaPorId(prod.categoria);
  let vSel = prod.variacoes.find(v => estoqueVariacao(v) > 0) || prod.variacoes[0];
  if (param("var")) vSel = prod.variacoes.find(v => v.id === param("var")) || vSel;
  let qtd = 1, imgAtual = 0;
  const ehFragrancia = !!prod.notas && ["perfumes", "body-splash"].includes(prod.categoria);
  const ehCuidado = ["hidratantes", "cremes-manteigas", "esfoliantes", "skincare"].includes(prod.categoria);

  // Fotos: principal, ambientada, itens do kit e demais cores
  const imagens = () => {
    const l = [imagemProduto(prod, { cor: vSel.cor }), imagemProduto(prod, { alt: true, cor: vSel.cor })];
    prod.itensKit.forEach(id => { const k = getProdutoPorId(id); if (k) l.push(imagemProduto(k)); });
    if (prod.tipoVariacao === "cor") prod.variacoes.filter(v => v.id !== vSel.id).forEach(v => l.push(imagemProduto(prod, { cor: v.cor })));
    return l;
  };
  const barra = (rotulo, n) => `<div class="medidor"><span>${rotulo}</span><div class="medidor__barras" role="img" aria-label="${rotulo}: ${n} de 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</div><small>${["", "Suave", "Leve", "Moderada", "Marcante", "Intensa"][n]}</small></div>`;

  app.innerHTML = `
  <div class="container">
    <nav class="migalhas" aria-label="Você está em"><a href="${url("index.html")}">Início</a><span aria-hidden="true">›</span><a href="categoria.html?cat=${cat.id}">${cat.nome}</a><span aria-hidden="true">›</span><a href="marca.html?id=${marca.id}">${escapeHTML(marca.nome)}</a><span aria-hidden="true">›</span><span aria-current="page">${escapeHTML(prod.nome)}</span></nav>
    <div class="produto">
      <section class="galeria" aria-label="Fotos do produto">
        <div class="galeria__miniaturas" id="miniaturas" role="tablist" aria-label="Miniaturas"></div>
        <div class="galeria__principal" id="galeria-principal">
          <img id="img-principal" alt="${escapeHTML(prod.nome)}">
          <div class="card-produto__selos">${selosHTML(prod, 3)}</div>
          <button class="galeria__ampliar btn-icone" id="ampliar" aria-label="Ampliar imagem em tela cheia"><i data-lucide="maximize-2"></i></button>
          <button class="galeria__seta galeria__seta--ant" data-g="-1" aria-label="Imagem anterior"><i data-lucide="chevron-left"></i></button>
          <button class="galeria__seta galeria__seta--prox" data-g="1" aria-label="Próxima imagem"><i data-lucide="chevron-right"></i></button>
        </div>
      </section>

      <section class="produto__info" aria-labelledby="nome-produto">
        <a class="produto__marca" href="marca.html?id=${marca.id}">${escapeHTML(marca.nome)}</a>
        <h1 id="nome-produto" class="produto__nome">${escapeHTML(prod.nome)}</h1>
        <p class="produto__meta">Linha ${escapeHTML(prod.linha)} • <span id="rotulo-var">${escapeHTML(vSel.rotulo)}</span> • SKU ${prod.sku}</p>
        <a href="#abas-produto" class="produto__avaliacao" id="ir-avaliacoes">${estrelas(prod.avaliacao)} <strong>${String(prod.avaliacao).replace(".", ",")}</strong> <span>(${prod.numAvaliacoes} avaliações)</span></a>
        <div class="produto__selos">${prod.selos.map(s => `<span class="selo selo--${s}">${ROTULO_SELO[s]}</span>`).join("")}</div>

        <div class="produto__preco" id="bloco-preco"></div>

        ${prod.variacoes.length > 1 ? `<p class="rotulo-campo">${prod.tipoVariacao === "cor" ? "Cor" : "Volume"}: <strong id="nome-var">${escapeHTML(vSel.rotulo)}</strong></p>
        <div class="variacoes" role="radiogroup" aria-label="Escolha a variação" id="variacoes">
          ${prod.variacoes.map(v => `<button class="variacao${v.cor && prod.tipoVariacao === "cor" ? " variacao--cor" : ""}" role="radio" data-var="${v.id}" ${v.cor && prod.tipoVariacao === "cor" ? `style="--cor:${v.cor}" title="${escapeHTML(v.rotulo)}"` : ""} ${estoqueVariacao(v) ? "" : "disabled"}>${v.cor && prod.tipoVariacao === "cor" ? `<span class="sr-only">${escapeHTML(v.rotulo)}</span>` : escapeHTML(v.rotulo)}</button>`).join("")}
        </div>` : ""}
        <p class="produto__estoque" id="estoque-info"></p>

        <div class="produto__compra" id="bloco-compra"></div>

        <div class="produto__frete card">
          <h2 class="h3"><i data-lucide="truck"></i> Calcular frete</h2>
          <form class="campo-acao" id="form-frete"><label for="cep-produto" class="sr-only">CEP</label><input id="cep-produto" inputmode="numeric" placeholder="00000-000" value="${escapeHTML(getExtras().cep)}"><button class="btn btn-contorno btn-sm">Calcular</button></form>
          <div id="resultado-frete"></div>
          <details class="retirada"><summary><i data-lucide="store"></i> Retirar na loja — ver disponibilidade</summary><ul id="disp-lojas"></ul></details>
        </div>
      </section>
    </div>

    ${ehFragrancia ? `
    <section class="fragrancia" aria-labelledby="t-frag">
      <h2 id="t-frag" class="titulo-secao">A fragrância</h2>
      <div class="fragrancia__grade">
        <div class="piramide" aria-label="Pirâmide olfativa">
          <div class="piramide__nivel piramide__nivel--topo"><span>Notas de topo</span><strong>${escapeHTML(prod.notas.topo)}</strong></div>
          <div class="piramide__nivel piramide__nivel--coracao"><span>Notas de coração</span><strong>${escapeHTML(prod.notas.coracao)}</strong></div>
          <div class="piramide__nivel piramide__nivel--fundo"><span>Notas de fundo</span><strong>${escapeHTML(prod.notas.fundo)}</strong></div>
        </div>
        <div class="fragrancia__dados">
          <dl class="ficha">
            <div><dt>Família olfativa</dt><dd>${escapeHTML(prod.familia)}</dd></div>
            <div><dt>Concentração</dt><dd>${escapeHTML(prod.concentracao || "—")}</dd></div>
            <div><dt>Público</dt><dd>${escapeHTML(prod.publico)}</dd></div>
            <div><dt>Ocasião</dt><dd>${prod.ocasioes.map(o => OCASIOES_PROD[o] || o).join(", ") || "—"}</dd></div>
            <div><dt>Estações</dt><dd>${prod.estacoes.join(", ") || "—"}</dd></div>
          </dl>
          ${prod.fixacao ? barra("Fixação", prod.fixacao) : ""}
          ${prod.projecao ? barra("Projeção", prod.projecao) : ""}
        </div>
      </div>
    </section>` : ""}

    ${ehCuidado ? `
    <section class="cuidado" aria-labelledby="t-cuid">
      <h2 id="t-cuid" class="titulo-secao">Para a sua pele</h2>
      <div class="grade-4 cuidado__grade">
        <div class="cuidado__item"><i data-lucide="user-round"></i><strong>Tipo de pele</strong><span>${prod.tipoPele.join(", ") || "Todos"}</span></div>
        <div class="cuidado__item"><i data-lucide="droplet"></i><strong>Textura</strong><span>${escapeHTML(prod.textura || "—")}</span></div>
        <div class="cuidado__item"><i data-lucide="flask-conical"></i><strong>Principais ativos</strong><span>${prod.ativos.join(", ") || "—"}</span></div>
        <div class="cuidado__item"><i data-lucide="sparkles"></i><strong>Benefícios</strong><span>${prod.beneficios.join(" • ") || "—"}</span></div>
      </div>
      <p class="texto-suave mt-1"><strong>Resultado esperado:</strong> pele ${prod.categoria === "skincare" ? "mais uniforme, hidratada e luminosa com o uso contínuo" : "macia, nutrida e delicadamente perfumada"} (resultado ilustrativo).</p>
    </section>` : ""}

    <section class="abas-produto" id="abas-produto">
      <div class="abas" role="tablist" aria-label="Informações do produto">
        ${[["descricao", "Descrição"], ["uso", "Modo de uso"], ["composicao", "Composição"], ["info", "Informações"], ["avaliacoes", `Avaliações (${getAvaliacoes(prod.id).length})`]].map(([k, t], i) => `<button class="aba" role="tab" id="aba-${k}" aria-controls="painel-${k}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${t}</button>`).join("")}
      </div>
      <div role="tabpanel" id="painel-descricao" aria-labelledby="aba-descricao" class="painel-aba"><p>${escapeHTML(prod.descricao)}</p>${prod.itensKit.length ? `<h3>Itens do kit</h3><ul class="lista-kit">${prod.itensKit.map(id => { const k = getProdutoPorId(id); return `<li>${cardMini(k)}</li>`; }).join("")}</ul>` : ""}</div>
      <div role="tabpanel" id="painel-uso" aria-labelledby="aba-uso" class="painel-aba" hidden><p>${escapeHTML(prod.modoUso)}</p></div>
      <div role="tabpanel" id="painel-composicao" aria-labelledby="aba-composicao" class="painel-aba" hidden><p>${escapeHTML(prod.ingredientes)}</p><p class="nota-demo">Composição ilustrativa — a lista oficial virá do fabricante (AINDA EM DEFINIÇÃO).</p></div>
      <div role="tabpanel" id="painel-info" aria-labelledby="aba-info" class="painel-aba" hidden>
        <dl class="ficha ficha--2">
          <div><dt>Marca</dt><dd>${escapeHTML(marca.nome)}</dd></div><div><dt>Origem</dt><dd>${escapeHTML(prod.origem)}</dd></div>
          <div><dt>Fabricante</dt><dd>${escapeHTML(prod.fabricante)}</dd></div><div><dt>Registro/notificação</dt><dd>${escapeHTML(prod.registro)}</dd></div>
          <div><dt>Validade (ilustrativa)</dt><dd>${dataBR(prod.validade)}</dd></div><div><dt>Lote</dt><dd>${escapeHTML(prod.lote)}</dd></div>
          <div><dt>Categoria</dt><dd>${cat.nome} / ${escapeHTML(prod.subcategoria)}</dd></div><div><dt>SKU</dt><dd>${prod.sku}</dd></div>
        </dl>
      </div>
      <div role="tabpanel" id="painel-avaliacoes" aria-labelledby="aba-avaliacoes" class="painel-aba" hidden></div>
    </section>

    <section class="secao-curta" id="compre-junto"></section>
    <section class="secao-curta"><div class="cabecalho-secao"><h2>Produtos semelhantes</h2></div><div class="grade-produtos" id="semelhantes"></div></section>
    <section class="secao-curta"><div class="cabecalho-secao"><h2>Quem viu também viu</h2></div><div class="grade-produtos" id="tambem-viu"></div></section>
  </div>
  <div class="barra-compra-mobile" id="barra-mobile"></div>`;

  /* ---------- Partes dinâmicas (dependem da variação) ---------- */
  function desenharGaleria() {
    const imgs = imagens();
    imgAtual = Math.min(imgAtual, imgs.length - 1);
    document.getElementById("img-principal").src = imgs[imgAtual];
    document.getElementById("img-principal").alt = `${prod.nome} — foto ${imgAtual + 1} de ${imgs.length}`;
    document.getElementById("miniaturas").innerHTML = imgs.map((src, i) => `<button role="tab" class="galeria__mini${i === imgAtual ? " ativa" : ""}" data-img="${i}" aria-selected="${i === imgAtual}" aria-label="Foto ${i + 1}"><img src="${src}" alt=""></button>`).join("");
  }
  function desenharPreco() {
    const pix = vSel.preco * (1 - CONFIG.PIX_DESCONTO);
    const desc = vSel.precoAntigo ? Math.round((1 - vSel.preco / vSel.precoAntigo) * 100) : 0;
    document.getElementById("bloco-preco").innerHTML = `
      ${vSel.precoAntigo ? `<p class="produto__antigo"><s>${moeda(vSel.precoAntigo)}</s> <span class="selo selo--oferta">-${desc}%</span></p>` : ""}
      <p class="produto__valor">${moeda(vSel.preco)}</p>
      <p class="produto__parcelas">até <strong>${parcelamento(vSel.preco).n}x de ${moeda(parcelamento(vSel.preco).valor)}</strong> sem juros <small>(regra AINDA EM DEFINIÇÃO)</small></p>
      <p class="produto__pix"><i data-lucide="qr-code"></i> <strong>${moeda(pix)}</strong> no Pix (${Math.round(CONFIG.PIX_DESCONTO * 100)}% OFF ilustrativo)</p>
      <p class="pontos-ganhos"><i data-lucide="gem"></i> Ganhe <strong>${Math.floor(vSel.preco * CONFIG.PONTOS_POR_REAL)} pontos</strong> de fidelidade</p>`;
    document.getElementById("rotulo-var").textContent = vSel.rotulo;
    const nv = document.getElementById("nome-var"); if (nv) nv.textContent = vSel.rotulo;
    document.querySelectorAll("#variacoes [data-var]").forEach(b => { const a = b.dataset.var === vSel.id; b.classList.toggle("ativa", a); b.setAttribute("aria-checked", a); });
    const est = estoqueVariacao(vSel);
    document.getElementById("estoque-info").innerHTML = est === 0 ? `<span class="badge badge--erro"><i data-lucide="x-circle"></i> Esgotado</span>` : est <= 5 ? `<span class="badge badge--aviso"><i data-lucide="alert-triangle"></i> Últimas ${est} unidades</span>` : `<span class="badge badge--ok"><i data-lucide="check"></i> Em estoque</span>`;
    const fav = getFavoritos().includes(prod.id), comp = getComparar().includes(prod.id);
    const msgWpp = encodeURIComponent(`Olá! Tenho interesse no produto ${prod.nome} (${vSel.rotulo}) — ${prod.sku}.`);
    document.getElementById("bloco-compra").innerHTML = est === 0
      ? `<button class="btn btn-primario btn-lg btn-bloco" data-acao="avise-me" data-id="${prod.id}"><i data-lucide="bell"></i> Avise-me quando chegar</button>`
      : `<div class="produto__linha-compra">
          <div class="qtd qtd--lg" role="group" aria-label="Quantidade"><button id="q-menos" aria-label="Diminuir quantidade"><i data-lucide="minus"></i></button><input id="q-valor" type="number" min="1" max="${est}" value="${qtd}" aria-label="Quantidade"><button id="q-mais" aria-label="Aumentar quantidade"><i data-lucide="plus"></i></button></div>
          <button class="btn btn-primario btn-lg produto__comprar" id="btn-comprar"><i data-lucide="shopping-cart"></i> Comprar</button>
        </div>
        <button class="btn btn-secundario btn-bloco" id="btn-add"><i data-lucide="shopping-bag"></i> Adicionar à sacola</button>`;
    document.getElementById("bloco-compra").insertAdjacentHTML("beforeend", `
      <div class="produto__acoes-sec">
        <button class="btn btn-contorno btn-sm btn-fav${fav ? " ativo" : ""}" data-acao="favoritar" data-id="${prod.id}" aria-pressed="${fav}"><i data-lucide="heart"></i> Favoritar</button>
        <button class="btn btn-contorno btn-sm" data-acao="comparar" data-id="${prod.id}"><i data-lucide="columns-3"></i> ${comp ? "No comparador" : "Comparar"}</button>
        <a class="btn btn-whatsapp btn-sm" href="https://wa.me/${CONFIG.WHATSAPP}?text=${msgWpp}" target="_blank" rel="noopener"><i data-lucide="message-circle"></i> Comprar pelo WhatsApp</a>
      </div>`);
    document.getElementById("disp-lojas").innerHTML = getLojas(true).map(l => { const n = estoqueVariacao(vSel, l.id); return `<li><span><strong>${escapeHTML(l.nome)}</strong><small>${escapeHTML(l.endereco)}</small></span>${n ? `<span class="badge badge--ok">${n > 3 ? "Disponível" : `Últimas ${n}`}</span>` : `<span class="badge badge--erro">Indisponível</span>`}</li>`; }).join("");
    document.getElementById("barra-mobile").innerHTML = `<div><strong>${moeda(vSel.preco)}</strong><small>${textoParcela(vSel.preco)}</small></div>${est ? `<button class="btn btn-primario" id="btn-comprar-mobile"><i data-lucide="shopping-cart"></i> Comprar</button>` : `<button class="btn btn-contorno" data-acao="avise-me" data-id="${prod.id}">Avise-me</button>`}`;
    desenharGaleria();
    icones();
  }
  desenharPreco();

  /* ---------- Eventos ---------- */
  const comprar = irParaSacola => {
    if (adicionarAoCarrinho(prod.id, vSel.id, qtd)) {
      if (irParaSacola) location.href = "carrinho.html";
      else { toast(`${prod.nome} adicionado à sacola.`); abrirMiniCarrinho(); }
    }
  };
  app.addEventListener("click", e => {
    const t = e.target;
    const v = t.closest("#variacoes [data-var]"); if (v) { vSel = prod.variacoes.find(x => x.id === v.dataset.var); qtd = 1; desenharPreco(); return; }
    const mini = t.closest("[data-img]"); if (mini) { imgAtual = +mini.dataset.img; desenharGaleria(); return; }
    const g = t.closest("[data-g]"); if (g) { const n = imagens().length; imgAtual = (imgAtual + +g.dataset.g + n) % n; desenharGaleria(); return; }
    if (t.closest("#q-mais")) { qtd = Math.min(estoqueVariacao(vSel), qtd + 1); document.getElementById("q-valor").value = qtd; }
    if (t.closest("#q-menos")) { qtd = Math.max(1, qtd - 1); document.getElementById("q-valor").value = qtd; }
    if (t.closest("#btn-comprar") || t.closest("#btn-comprar-mobile")) comprar(true);
    if (t.closest("#btn-add")) comprar(false);
    if (t.closest("#ampliar")) abrirTelaCheia();
    if (t.closest("#ir-avaliacoes")) { e.preventDefault(); ativarAba("avaliacoes"); document.getElementById("abas-produto").scrollIntoView({ behavior: "smooth" }); }
    if (t.closest('[data-acao="comparar"]')) setTimeout(desenharPreco, 0);
  });
  app.addEventListener("change", e => { if (e.target.id === "q-valor") { qtd = Math.max(1, Math.min(estoqueVariacao(vSel), parseInt(e.target.value, 10) || 1)); e.target.value = qtd; } });

  // Zoom ao passar o mouse
  const principal = document.getElementById("galeria-principal"), img = document.getElementById("img-principal");
  principal.addEventListener("mousemove", e => {
    if (e.target.closest("button")) return img.classList.remove("zoom");
    const r = principal.getBoundingClientRect();
    img.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
    img.classList.add("zoom");
  });
  principal.addEventListener("mouseleave", () => img.classList.remove("zoom"));
  principal.addEventListener("dblclick", abrirTelaCheia);
  // Deslizar a galeria no celular
  let x0 = null;
  principal.addEventListener("touchstart", e => (x0 = e.touches[0].clientX), { passive: true });
  principal.addEventListener("touchend", e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) { const n = imagens().length; imgAtual = (imgAtual + (dx < 0 ? 1 : -1) + n) % n; desenharGaleria(); } x0 = null; });

  function abrirTelaCheia() {
    const imgs = imagens();
    const m = abrirModal({ titulo: escapeHTML(prod.nome), largura: "modal--tela", html: `<div class="tela-cheia"><button class="seta" data-tc="-1" aria-label="Anterior"><i data-lucide="chevron-left"></i></button><img id="tc-img" src="${imgs[imgAtual]}" alt="${escapeHTML(prod.nome)}"><button class="seta" data-tc="1" aria-label="Próxima"><i data-lucide="chevron-right"></i></button></div><p class="texto-centro texto-suave" id="tc-cont">${imgAtual + 1} / ${imgs.length} — use as setas do teclado</p>` });
    const mover = d => { imgAtual = (imgAtual + d + imgs.length) % imgs.length; document.getElementById("tc-img").src = imgs[imgAtual]; document.getElementById("tc-cont").textContent = `${imgAtual + 1} / ${imgs.length} — use as setas do teclado`; desenharGaleria(); };
    m.el.addEventListener("click", e => { const b = e.target.closest("[data-tc]"); if (b) mover(+b.dataset.tc); });
    const k = e => { if (!document.body.contains(m.el)) return document.removeEventListener("keydown", k); if (e.key === "ArrowLeft") mover(-1); if (e.key === "ArrowRight") mover(1); };
    document.addEventListener("keydown", k);
  }

  // Frete
  mascaraCEP(document.getElementById("cep-produto"));
  document.getElementById("form-frete").addEventListener("submit", e => {
    e.preventDefault();
    const cep = document.getElementById("cep-produto").value;
    const ops = calcularFrete(cep, vSel.preco * qtd);
    if (!ops) return toast("CEP inválido. Digite os 8 números.", "erro");
    const ex = getExtras(); ex.cep = cep; setExtras(ex);
    document.getElementById("resultado-frete").innerHTML = `<ul class="lista-frete">${ops.map(o => `<li><span><strong>${o.nome}</strong> <small>${o.prazo}</small></span><b>${o.valor === 0 ? "Grátis" : moeda(o.valor)}</b></li>`).join("")}<li><span><strong>Retirar na loja</strong> <small>a partir de 2h após a confirmação</small></span><b>Grátis</b></li></ul><p class="nota-demo">Valores e prazos simulados.</p>`;
  });

  // Abas acessíveis (setas do teclado)
  const abas = [...app.querySelectorAll(".abas [role=tab]")];
  function ativarAba(chave) {
    abas.forEach(a => { const on = a.id === "aba-" + chave; a.setAttribute("aria-selected", on); a.tabIndex = on ? 0 : -1; document.getElementById(a.getAttribute("aria-controls")).hidden = !on; });
  }
  abas.forEach((a, i) => {
    a.addEventListener("click", () => ativarAba(a.id.replace("aba-", "")));
    a.addEventListener("keydown", e => { if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return; const n = abas[(i + (e.key === "ArrowRight" ? 1 : -1) + abas.length) % abas.length]; n.focus(); n.click(); });
  });

  renderAvaliacoes(prod);
  renderRelacionados(prod);
  document.addEventListener("favoritos-alterados", desenharPreco);
  icones();
}
const OCASIOES_PROD = { dia: "Dia", noite: "Noite", trabalho: "Trabalho", encontro: "Encontro", verao: "Verão", inverno: "Inverno" };

/* ---------- Avaliações ---------- */
function renderAvaliacoes(prod, filtro = 0) {
  const alvo = document.getElementById("painel-avaliacoes");
  const todas = getAvaliacoes(prod.id);
  const lista = filtro ? todas.filter(a => a.nota === filtro) : todas;
  const media = todas.length ? todas.reduce((t, a) => t + a.nota, 0) / todas.length : 0;
  const dist = [5, 4, 3, 2, 1].map(n => [n, todas.filter(a => a.nota === n).length]);
  const c = clienteAtual();
  alvo.innerHTML = `
    <div class="avaliacoes">
      <div class="avaliacoes__resumo">
        <p class="avaliacoes__media">${media.toFixed(1).replace(".", ",")}</p>${estrelas(media)}<p class="texto-suave">${todas.length} avaliações</p>
        <ul class="distribuicao">${dist.map(([n, q]) => `<li><button class="link-btn" data-filtro-av="${n}" aria-pressed="${filtro === n}">${n}★</button><div class="progresso progresso--dourado"><span style="width:${todas.length ? (q / todas.length) * 100 : 0}%"></span></div><small>${q}</small></li>`).join("")}</ul>
        ${filtro ? `<button class="link-btn" data-filtro-av="0">Mostrar todas</button>` : ""}
      </div>
      <div class="avaliacoes__lista">
        ${c ? `<form class="card form-avaliacao" id="form-avaliacao"><h3>Avaliar produto</h3>
            <fieldset><legend>Sua nota</legend><div class="nota-escolha">${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="nota" value="${n}" ${n === 5 ? "checked" : ""}><span aria-hidden="true">★</span><span class="sr-only">${n} estrela${n > 1 ? "s" : ""}</span></label>`).join("")}</div></fieldset>
            <div class="campo"><label for="av-titulo">Título</label><input id="av-titulo" maxlength="60" required></div>
            <div class="campo"><label for="av-texto">Comentário</label><textarea id="av-texto" maxlength="500" required></textarea></div>
            <button class="btn btn-primario">Publicar avaliação</button></form>`
          : `<p class="msg msg--info"><i data-lucide="info"></i> <span><a href="login.html?redirect=${encodeURIComponent("produto.html?id=" + prod.id)}">Entre na sua conta</a> para avaliar este produto.</span></p>`}
        ${lista.length ? lista.map(a => `<article class="avaliacao"><div class="linha-flex espaco-entre">${estrelas(a.nota)}<small class="texto-suave">${dataBR(a.data)}</small></div><h4>${escapeHTML(a.titulo)}</h4><p>${escapeHTML(a.texto)}</p><p class="avaliacao__autor">${escapeHTML(a.nome)} ${a.verificada ? `<span class="badge badge--ok"><i data-lucide="badge-check"></i> Compra verificada</span>` : ""}</p></article>`).join("") : `<p class="texto-suave">Nenhuma avaliação com essa nota.</p>`}
        <p class="nota-demo">Avaliações fictícias para demonstração.</p>
      </div>
    </div>`;
  icones();
  alvo.querySelectorAll("[data-filtro-av]").forEach(b => b.addEventListener("click", () => renderAvaliacoes(prod, +b.dataset.filtroAv)));
  const f = document.getElementById("form-avaliacao");
  if (f) f.addEventListener("submit", e => {
    e.preventDefault();
    const titulo = document.getElementById("av-titulo").value.trim(), texto = document.getElementById("av-texto").value.trim();
    if (titulo.length < 3 || texto.length < 10) return toast("Escreva um título e um comentário com pelo menos 10 caracteres.", "erro");
    salvarAvaliacao({ id: uid("av"), produtoId: prod.id, nome: c.nome.split(" ")[0] + " " + c.nome.split(" ").slice(-1)[0][0] + ".", nota: +f.nota.value, titulo, texto, data: new Date().toISOString(), verificada: getPedidos({ clienteId: c.id }).some(p => p.itens.some(i => i.produtoId === prod.id)) });
    toast("Obrigada! Sua avaliação foi publicada.");
    renderAvaliacoes(prod);
    document.getElementById("aba-avaliacoes").textContent = `Avaliações (${getAvaliacoes(prod.id).length})`;
  });
}

/* ---------- Compre junto, semelhantes e quem viu também viu ---------- */
function renderRelacionados(prod) {
  const todos = getProdutos().filter(p => p.id !== prod.id && !produtoEsgotado(p));
  const junto = todos.filter(p => p.linha === prod.linha && p.categoria !== "kits").slice(0, 2);
  const cj = document.getElementById("compre-junto");
  if (junto.length) {
    const conjunto = [prod, ...junto];
    const total = conjunto.reduce((t, p) => t + precoBase(p).preco, 0);
    cj.innerHTML = `<div class="compre-junto card"><h2 class="h3"><i data-lucide="sparkles"></i> Combine com — linha ${escapeHTML(prod.linha)}</h2>
      <div class="compre-junto__itens">${conjunto.map((p, i) => `${i ? '<span class="compre-junto__mais" aria-hidden="true">+</span>' : ""}<a href="produto.html?id=${p.id}" class="compre-junto__item"><img src="${imagemProduto(p)}" alt=""><span>${escapeHTML(p.nome)}</span><strong>${moeda(precoBase(p).preco)}</strong></a>`).join("")}
      <div class="compre-junto__total"><p>Preço do conjunto</p><strong>${moeda(total)}</strong><small>${textoParcela(total)}</small><button class="btn btn-primario" id="add-conjunto">Adicionar os ${conjunto.length} à sacola</button></div></div></div>`;
    document.getElementById("add-conjunto").addEventListener("click", () => {
      const ok = conjunto.every(p => adicionarAoCarrinho(p.id, precoBase(p).id, 1));
      if (ok) { toast("Conjunto adicionado à sacola!"); abrirMiniCarrinho(); }
    });
  }
  const sem = todos.filter(p => p.categoria === prod.categoria && (p.familia === prod.familia || p.marca === prod.marca)).concat(todos.filter(p => p.categoria === prod.categoria));
  document.getElementById("semelhantes").innerHTML = [...new Set(sem)].slice(0, 4).map(p => cardProduto(p)).join("");
  const vistos = DB.get("vistos", []).filter(id => id !== prod.id).map(getProdutoPorId).filter(Boolean);
  const viu = vistos.length >= 2 ? vistos : todos.sort((a, b) => b.vistos - a.vistos);
  document.getElementById("tambem-viu").innerHTML = viu.slice(0, 4).map(p => cardProduto(p)).join("");
  icones();
}
