/* =========================================================================
   home.js — Página inicial (vitrine pública)
   Cada seção é preenchida a partir da camada de dados, então os produtos,
   banners e marcas cadastrados no painel administrativo aparecem aqui.
   ========================================================================= */

document.addEventListener("DOMContentLoaded", () => {
  if (document.body.dataset.page !== "home") return;
  renderHero(document.getElementById("hero"));
  renderBeneficios();
  renderCategoriasHome();
  renderMarcasHome();
  renderVitrines();
  renderRituais();
  renderLancamentos();
  renderMaisVendidos();
  renderKitsHome();
  renderDepoimentos();
  renderLojasHome();
  renderInstagram();
  icones();
  iniciarCarrosseis();
  iniciarRevelar();
  document.addEventListener("favoritos-alterados", renderFeitoParaVoce);
});

function renderBeneficios() {
  document.getElementById("beneficios").innerHTML = CONFIG.BENEFICIOS.map(b =>
    `<li class="beneficio"><i data-lucide="${b.icone}"></i><p><strong>${b.titulo}</strong> ${b.texto}</p></li>`).join("");
}

function renderCategoriasHome() {
  const prods = getProdutos();
  document.getElementById("categorias-home").innerHTML = getCategorias().filter(c => c.id !== "acessorios").map(c => {
    const n = prods.filter(p => p.categoria === c.id).length;
    const href = c.id === "kits" ? pagina("kits-presentes.html") : pagina("categoria.html?cat=" + c.id);
    return `<li><a class="categoria-circulo" href="${href}"><span class="categoria-circulo__icone"><i data-lucide="${c.icone}"></i></span><span class="categoria-circulo__nome">${c.nome}</span><span class="categoria-circulo__qtd">${n} produto${n === 1 ? "" : "s"}</span></a></li>`;
  }).join("");
}

function renderMarcasHome() {
  document.getElementById("marcas-trilho").innerHTML = getMarcas().map(m =>
    `<a class="marca-circulo" href="${pagina("marca.html?id=" + m.id)}"><span class="marca-circulo__logo">${escapeHTML(m.sigla)}</span><span class="marca-circulo__nome">${escapeHTML(m.nome)}</span></a>`).join("");
}

/** Vitrines por marca e por linha */
function renderVitrines() {
  const prods = getProdutos();
  const vitrines = [
    { id: "v-marca", titulo: "Doux Velours", link: pagina("marca.html?id=doux-velours"), itens: prods.filter(p => p.marca === "doux-velours") },
    { id: "v-vanilla", titulo: "Linha Vanilla", link: pagina("catalogo.html?q=vanilla"), itens: prods.filter(p => /vanilla/i.test(p.nome + p.linha)) },
    { id: "v-splash", titulo: "Body Splash mais amados", link: pagina("categoria.html?cat=body-splash&ordem=vendidos"), itens: prods.filter(p => p.categoria === "body-splash").sort((a, b) => b.vendidos - a.vendidos) }
  ];
  document.getElementById("vitrines").innerHTML = vitrines.map((v, i) => `
    <section class="secao-vitrine${i % 2 ? " secao--rosa" : ""}" aria-labelledby="${v.id}-t">
      <div class="container">
        <div class="cabecalho-secao">
          <div class="cabecalho-secao__titulo"><h2 id="${v.id}-t">${v.titulo}</h2><a class="ver-todos" href="${v.link}">Ver todos <i data-lucide="arrow-right"></i></a></div>
          <div class="setas"><button class="seta" data-carrossel="${v.id}" data-dir="-1" aria-label="Anteriores de ${v.titulo}"><i data-lucide="chevron-left"></i></button><button class="seta" data-carrossel="${v.id}" data-dir="1" aria-label="Próximos de ${v.titulo}"><i data-lucide="chevron-right"></i></button></div>
        </div>
        <div class="carrossel" id="${v.id}"><div class="carrossel__trilho">${v.itens.map(p => cardProduto(p)).join("")}</div></div>
      </div>
    </section>`).join("");
}

/** Bloco editorial de rituais */
function renderRituais() {
  const rituais = [
    { id: "manha", titulo: "Rotina da manhã", sub: "Pele fresca e luminosa", cor: "linear-gradient(160deg,#FBE9DA,#F3C9CF)", prods: ["p31", "p35"] },
    { id: "noite", titulo: "Rotina da noite", sub: "Renovação enquanto você dorme", cor: "linear-gradient(160deg,#5E2A45,#2B1D1F)", prods: ["p34", "p22"], escuro: true },
    { id: "autocuidado", titulo: "Autocuidado", sub: "O ritual do banho", cor: "linear-gradient(160deg,#F6ECE3,#E8B4B8)", prods: ["p26", "p20"] },
    { id: "dia-a-dia", titulo: "Perfume para o dia a dia", sub: "Leveza que acompanha", cor: "linear-gradient(160deg,#FDF5F4,#E9D3C6)", prods: ["p9", "p12"] }
  ];
  document.getElementById("rituais").innerHTML = rituais.map(r => `
    <a class="ritual${r.escuro ? " ritual--escuro" : ""} revelar" href="${pagina("catalogo.html?ritual=" + r.id)}" style="--fundo:${r.cor}">
      <span class="ritual__foto" aria-hidden="true">${r.prods.map(id => `<img src="${imagemProduto(getProdutoPorId(id), { transparente: true })}" alt="">`).join("")}</span>
      <span class="ritual__texto"><strong>${r.titulo}</strong><small>${r.sub}</small></span>
    </a>`).join("");
}

function renderLancamentos() {
  const itens = getProdutos().filter(p => p.selos.includes("lancamento")).concat(getProdutos().filter(p => p.categoria === "perfumes" && !p.selos.includes("lancamento")))
    .slice(0, 10);
  document.getElementById("lancamentos-trilho").innerHTML = itens.map(p => cardProduto(p, { detalhes: true })).join("");
}

function renderMaisVendidos() {
  const top = getProdutos().slice().sort((a, b) => b.vendidos - a.vendidos).slice(0, 5);
  document.getElementById("mais-vendidos").innerHTML = top.map((p, i) => `
    <li class="ranking__item">
      <span class="ranking__pos">${i + 1}</span>
      <a href="${linkProduto(p)}"><img src="${imagemProduto(p)}" alt=""></a>
      <div class="ranking__info"><a href="${linkProduto(p)}">${escapeHTML(p.nome)}</a>${estrelas(p.avaliacao, p.numAvaliacoes)}</div>
      <strong class="ranking__preco">${moeda(precoBase(p).preco)}</strong>
    </li>`).join("");
  renderFeitoParaVoce();
}

function renderFeitoParaVoce() {
  const c = clienteAtual();
  document.getElementById("fpv-sub").textContent = c ? `Selecionados para você, ${c.nome.split(" ")[0]}, a partir dos seus favoritos e compras` : "Os queridinhos das nossas clientes — entre para receber recomendações personalizadas";
  document.getElementById("feito-para-voce").innerHTML = recomendarProdutos(null, 4).map(p => `
    <div class="fpv">
      <a href="${linkProduto(p)}"><img src="${imagemProduto(p, { alt: true })}" alt="${escapeHTML(p.nome)}" loading="lazy"></a>
      <a class="fpv__nome" href="${linkProduto(p)}">${escapeHTML(p.nome)}</a>
      <span class="fpv__preco">${moeda(precoBase(p).preco)}</span>
      <button class="btn btn-contorno btn-sm" data-acao="comprar" data-id="${p.id}">Adicionar à sacola</button>
    </div>`).join("");
  icones();
}

function renderKitsHome() {
  const datas = [
    { id: "natal", nome: "Natal", texto: "Presentes que encantam na ceia." },
    { id: "maes", nome: "Dia das Mães", texto: "Para quem merece todo o carinho." },
    { id: "namorados", nome: "Dia dos Namorados", texto: "Fragrâncias para celebrar o amor." }
  ];
  const kits = getProdutos().filter(p => p.categoria === "kits");
  const tabs = document.getElementById("kits-abas"), alvo = document.getElementById("kits-home");
  const desenhar = id => {
    const d = datas.find(x => x.id === id);
    tabs.querySelectorAll("button").forEach(b => { b.classList.toggle("ativo", b.dataset.data === id); b.setAttribute("aria-pressed", b.dataset.data === id); });
    document.getElementById("kits-texto").textContent = d.texto;
    alvo.innerHTML = kits.map(p => cardProduto(p)).join("");
    icones();
  };
  tabs.innerHTML = datas.map(d => `<button class="chip" data-data="${d.id}" aria-pressed="false">${d.nome}</button>`).join("");
  tabs.addEventListener("click", e => { const b = e.target.closest("[data-data]"); if (b) desenhar(b.dataset.data); });
  desenhar("natal");
}

function renderDepoimentos() {
  const deps = [
    ["Larissa M.", "Loja Shopping", "Fiz a consultoria e saí com o perfume perfeito. A atendente lembrou das minhas preferências quando voltei!", 5],
    ["Bruna T.", "Compra no site", "Chegou super rápido, bem embalado e com amostras. O body splash de baunilha virou minha assinatura.", 5],
    ["Helena R.", "WhatsApp", "Deixei itens na sacola e a consultora me ajudou a finalizar pelo WhatsApp. Atendimento impecável.", 5]
  ];
  document.getElementById("depoimentos").innerHTML = deps.map(d => `
    <figure class="depoimento revelar">
      ${estrelas(d[3])}
      <blockquote>“${d[2]}”</blockquote>
      <figcaption><span class="avatar avatar--sm">${iniciais(d[0])}</span><span><strong>${d[0]}</strong><small>${d[1]}</small></span></figcaption>
      <span class="selo">Depoimento de exemplo</span>
    </figure>`).join("");
}

function renderLojasHome() {
  document.getElementById("lojas-home").innerHTML = getLojas(true).filter(l => l.ativo).map(l => `
    <article class="loja-card revelar">
      <span class="loja-card__icone"><i data-lucide="${l.tipo === "Quiosque" ? "store" : "map-pin"}"></i></span>
      <h3>${escapeHTML(l.nome)}</h3>
      <p>${escapeHTML(l.endereco)}<br>${escapeHTML(l.cidade)}</p>
      <p class="texto-suave"><i data-lucide="clock"></i> ${escapeHTML(l.horario)}</p>
      <a class="btn btn-contorno btn-sm" href="${pagina("lojas.html#" + l.id)}"><i data-lucide="navigation"></i> Como chegar</a>
    </article>`).join("");
}

function renderInstagram() {
  const ids = ["p9", "p1", "p26", "p37", "p42", "p12"];
  document.getElementById("instagram").innerHTML = ids.map(id => {
    const p = getProdutoPorId(id);
    return `<a class="insta" href="${CONFIG.REDES.instagram}" aria-label="Ver publicação no Instagram (exemplo)"><img src="${imagemProduto(p, { alt: true })}" alt="Foto de exemplo: ${escapeHTML(p.nome)}" loading="lazy"><span class="insta__over"><i data-lucide="instagram"></i></span></a>`;
  }).join("");
}
