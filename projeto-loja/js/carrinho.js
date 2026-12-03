/* =========================================================================
   carrinho.js — Sacola, cupom, frete (simulado), parcelamento,
   embalagem de presente, amostras grátis, minicarrinho e página da sacola.
   ========================================================================= */

/* ---------- API da sacola ------------------------------------------------ */
function getCarrinho() {
  const c = clienteAtual();
  return c ? c.carrinho : DB.get("carrinho_visitante", []);
}
function setCarrinho(itens) {
  const c = clienteAtual();
  if (c) { c.carrinho = itens; c.carrinhoAtualizado = new Date().toISOString(); salvarCliente(c); }
  else DB.set("carrinho_visitante", itens);
  atualizarContadores();
  renderMiniCarrinho();
  document.dispatchEvent(new CustomEvent("carrinho-alterado"));
}
/** Adiciona um item respeitando o estoque. Retorna true se conseguiu. */
function adicionarAoCarrinho(produtoId, variacaoId, qtd = 1) {
  const p = getProdutoPorId(produtoId); if (!p) return false;
  const v = getVariacao(p, variacaoId);
  const itens = getCarrinho().slice();
  const ex = itens.find(i => i.variacaoId === v.id);
  const total = (ex ? ex.qtd : 0) + qtd;
  if (total > estoqueVariacao(v)) { toast(estoqueVariacao(v) ? `Só temos ${estoqueVariacao(v)} unidade(s) disponíveis.` : "Produto esgotado.", "erro"); return false; }
  if (ex) ex.qtd = total; else itens.push({ produtoId, variacaoId: v.id, qtd });
  setCarrinho(itens);
  // Registra o interesse na jornada (no máximo um registro por hora)
  const c = clienteAtual();
  if (c) {
    const ultimo = getEventos(c.id).find(e => e.tipo === "carrinho");
    if (!ultimo || Date.now() - new Date(ultimo.data) > 3600000) adicionarEventoJornada({ clienteId: c.id, canal: "site", lojaId: null, tipo: "carrinho", descricao: `Adicionou ${p.nome} à sacola.` });
  }
  return true;
}
function alterarQuantidade(indice, qtd) {
  const itens = getCarrinho().slice(); const it = itens[indice]; if (!it) return;
  const v = getVariacao(getProdutoPorId(it.produtoId), it.variacaoId);
  if (qtd < 1) return removerDoCarrinho(indice);
  if (qtd > estoqueVariacao(v)) return toast(`Estoque disponível: ${estoqueVariacao(v)} unidade(s).`, "erro");
  it.qtd = qtd; setCarrinho(itens);
}
function removerDoCarrinho(indice) { const itens = getCarrinho().slice(); itens.splice(indice, 1); setCarrinho(itens); }
function limparCarrinho() { setCarrinho([]); DB.set("sacola_extras", extrasPadrao()); }

/** Itens com dados completos do produto */
function itensDetalhados(itens = getCarrinho()) {
  return itens.map(i => {
    const produto = getProdutoPorId(i.produtoId); if (!produto) return null;
    const variacao = getVariacao(produto, i.variacaoId);
    return Object.assign({}, i, { produto, variacao, total: variacao.preco * i.qtd });
  }).filter(Boolean);
}
function subtotalCarrinho() { return itensDetalhados().reduce((t, i) => t + i.total, 0); }

/* ---------- Extras: cupom, CEP, presente, amostras ----------------------- */
function extrasPadrao() { return { cupom: null, cep: "", freteOpcao: "economico", presente: { ativo: false, mensagem: "" }, amostras: [] }; }
function getExtras() { return Object.assign(extrasPadrao(), DB.get("sacola_extras", {})); }
function setExtras(e) { DB.set("sacola_extras", e); }

/** Frete SIMULADO — valores e prazos fictícios calculados a partir do CEP */
function calcularFrete(cep, subtotal) {
  const d = String(cep).replace(/\D/g, ""); if (d.length !== 8) return null;
  const r = +d[0]; const base = 14.9 + r * 1.8;
  const gratis = subtotal >= CONFIG.FRETE_GRATIS_MIN;
  return [
    { id: "economico", nome: "Econômico", valor: gratis ? 0 : +base.toFixed(2), prazo: `${5 + (r % 4)} a ${8 + (r % 4)} dias úteis` },
    { id: "expresso", nome: "Expresso", valor: +(base * 1.9).toFixed(2), prazo: `${1 + (r % 3)} a ${3 + (r % 3)} dias úteis` }
  ];
}

/** Resumo de valores da sacola */
function resumoSacola() {
  const ex = getExtras();
  const subtotal = subtotalCarrinho();
  let desconto = 0, freteGratisCupom = false, cupom = null;
  if (ex.cupom) {
    const r = validarCupom(ex.cupom, subtotal);
    if (r.ok) {
      cupom = r.cupom;
      if (cupom.tipo === "percentual") desconto = subtotal * cupom.valor / 100;
      if (cupom.tipo === "valor") desconto = Math.min(cupom.valor, subtotal);
      if (cupom.tipo === "frete") freteGratisCupom = true;
    }
  }
  let frete = null, freteInfo = null;
  if (ex.cep) {
    const ops = calcularFrete(ex.cep, subtotal);
    if (ops) { freteInfo = ops.find(o => o.id === ex.freteOpcao) || ops[0]; frete = freteGratisCupom ? 0 : freteInfo.valor; }
  }
  const presente = ex.presente.ativo ? CONFIG.EMBALAGEM_PRESENTE : 0;
  const total = Math.max(0, subtotal - desconto + (frete || 0) + presente);
  return { subtotal, desconto: +desconto.toFixed(2), frete, freteInfo, freteGratisCupom, presente, total: +total.toFixed(2), cupom, extras: ex };
}

/** Barra "Faltam R$ X para frete grátis" */
function barraFreteGratis(subtotal) {
  const falta = CONFIG.FRETE_GRATIS_MIN - subtotal;
  const pct = Math.min(100, Math.round((subtotal / CONFIG.FRETE_GRATIS_MIN) * 100));
  return `<div class="frete-progresso">
    <p>${falta > 0 ? `Faltam <strong>${moeda(falta)}</strong> para ganhar <strong>frete grátis</strong>` : `<i data-lucide="party-popper"></i> Você ganhou <strong>frete grátis</strong>!`}</p>
    <div class="progresso" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="Progresso para frete grátis"><span style="width:${pct}%"></span></div>
  </div>`;
}

function linhaItemHTML(i, idx, compacto = false) {
  const p = i.produto, v = i.variacao;
  return `<li class="item-sacola${compacto ? " item-sacola--compacto" : ""}">
    <a href="${linkProduto(p)}"><img src="${imagemProduto(p, { cor: v.cor })}" alt="${escapeHTML(p.nome)}"></a>
    <div class="item-sacola__info">
      <p class="card-produto__marca">${escapeHTML(getMarcaPorId(p.marca).nome)}</p>
      <a class="item-sacola__nome" href="${linkProduto(p)}">${escapeHTML(p.nome)}</a>
      <p class="item-sacola__var">${p.tipoVariacao === "cor" ? "Cor" : "Opção"}: ${escapeHTML(v.rotulo)}</p>
      <div class="item-sacola__linha">
        <div class="qtd" role="group" aria-label="Quantidade de ${escapeHTML(p.nome)}">
          <button data-car="menos" data-idx="${idx}" aria-label="Diminuir quantidade"><i data-lucide="minus"></i></button>
          <input type="number" min="1" value="${i.qtd}" data-car="qtd" data-idx="${idx}" aria-label="Quantidade">
          <button data-car="mais" data-idx="${idx}" aria-label="Aumentar quantidade"><i data-lucide="plus"></i></button>
        </div>
        <strong class="item-sacola__preco">${moeda(i.total)}</strong>
      </div>
      <div class="item-sacola__acoes">
        ${compacto ? "" : `<button class="link-btn" data-car="mover-fav" data-idx="${idx}"><i data-lucide="heart"></i> Mover para favoritos</button>`}
        <button class="link-btn" data-car="remover" data-idx="${idx}"><i data-lucide="trash-2"></i> Remover</button>
      </div>
    </div>
  </li>`;
}

/* ---------- Minicarrinho (gaveta lateral) -------------------------------- */
function abrirMiniCarrinho() { renderMiniCarrinho(); abrirGaveta("minicarrinho"); }
function renderMiniCarrinho() {
  const alvo = document.getElementById("minicarrinho-conteudo"); if (!alvo) return;
  const itens = itensDetalhados();
  if (!itens.length) {
    alvo.innerHTML = estadoVazio("shopping-bag", "Sua sacola está vazia", "Que tal começar pelos mais vendidos?", `<a class="btn btn-primario" href="${pagina("catalogo.html?ordem=vendidos")}">Ver produtos</a>`);
    icones(); return;
  }
  const sub = subtotalCarrinho();
  alvo.innerHTML = `${barraFreteGratis(sub)}
    <ul class="lista-sacola">${itens.map((i, idx) => linhaItemHTML(i, idx, true)).join("")}</ul>
    <div class="minicarrinho__rodape">
      <div class="linha-total"><span>Subtotal</span><strong>${moeda(sub)}</strong></div>
      <p class="texto-suave">${textoParcela(sub)} • Frete e cupom na sacola</p>
      <a class="btn btn-contorno btn-bloco" href="${pagina("carrinho.html")}">Ver sacola</a>
      <a class="btn btn-primario btn-bloco" href="${pagina("checkout.html")}">Finalizar compra</a>
    </div>`;
  icones();
}

/* Ações dos itens (minicarrinho e página da sacola) */
document.addEventListener("click", e => {
  const b = e.target.closest("[data-car]"); if (!b || b.tagName === "INPUT") return;
  const idx = +b.dataset.idx; const it = getCarrinho()[idx];
  if (b.dataset.car === "mais" && it) alterarQuantidade(idx, it.qtd + 1);
  if (b.dataset.car === "menos" && it) alterarQuantidade(idx, it.qtd - 1);
  if (b.dataset.car === "remover" && it) { removerDoCarrinho(idx); toast("Item removido da sacola.", "info"); }
  if (b.dataset.car === "mover-fav" && it) {
    if (!getFavoritos().includes(it.produtoId)) alternarFavorito(it.produtoId);
    removerDoCarrinho(idx); toast("Movido para os favoritos.");
  }
});
document.addEventListener("change", e => {
  const i = e.target.closest('input[data-car="qtd"]'); if (!i) return;
  alterarQuantidade(+i.dataset.idx, parseInt(i.value, 10) || 1);
});

/* =========================================================================
   PÁGINA DA SACOLA (carrinho.html)
   ========================================================================= */
function renderPaginaCarrinho() {
  const alvo = document.getElementById("sacola-app"); if (!alvo) return;
  const itens = itensDetalhados();
  if (!itens.length) {
    alvo.innerHTML = estadoVazio("shopping-bag", "Sua sacola está vazia", "Explore nossos perfumes, body splashes e kits para presente.", `<a class="btn btn-primario" href="${pagina("catalogo.html")}">Explorar produtos</a> <a class="btn btn-contorno" href="${pagina("favoritos.html")}">Ver favoritos</a>`);
    icones(); return;
  }
  const r = resumoSacola(); const ex = r.extras;
  const opcoesFrete = ex.cep ? calcularFrete(ex.cep, r.subtotal) : null;
  const amostrasDisp = getProdutos().filter(p => p.amostra);
  alvo.innerHTML = `
  <div class="sacola">
    <div class="sacola__itens">
      <div class="card">
        <div class="card__topo"><h2 class="h3">Itens (${itens.reduce((t, i) => t + i.qtd, 0)})</h2><button class="link-btn" id="limpar-sacola"><i data-lucide="trash"></i> Esvaziar sacola</button></div>
        ${barraFreteGratis(r.subtotal)}
        <ul class="lista-sacola">${itens.map((i, idx) => linhaItemHTML(i, idx)).join("")}</ul>
      </div>
      <div class="card">
        <h2 class="h3"><i data-lucide="gift"></i> Embalagem para presente</h2>
        <label class="check"><input type="checkbox" id="presente" ${ex.presente.ativo ? "checked" : ""}> <span>Quero embalagem para presente (+ ${moeda(CONFIG.EMBALAGEM_PRESENTE)})</span></label>
        <div class="campo" id="campo-msg" ${ex.presente.ativo ? "" : "hidden"}><label for="msg-presente">Mensagem do cartão (opcional)</label><textarea id="msg-presente" maxlength="200" rows="2" placeholder="Escreva uma mensagem carinhosa…">${escapeHTML(ex.presente.mensagem)}</textarea><small class="texto-suave">Até 200 caracteres.</small></div>
      </div>
      <div class="card">
        <h2 class="h3"><i data-lucide="sparkles"></i> Escolha até 2 amostras grátis</h2>
        <div class="amostras-escolha">${amostrasDisp.map(p => `<label class="amostra-op${ex.amostras.includes(p.id) ? " ativa" : ""}"><input type="checkbox" value="${p.id}" ${ex.amostras.includes(p.id) ? "checked" : ""} data-amostra><img src="${imagemProduto(p)}" alt=""><span>${escapeHTML(p.nome)}</span></label>`).join("")}</div>
      </div>
    </div>
    <aside class="sacola__resumo">
      <div class="card resumo">
        <h2 class="h3">Resumo do pedido</h2>
        <form class="campo-acao" id="form-cupom"><label for="cupom" class="sr-only">Cupom de desconto</label><input id="cupom" placeholder="Cupom de desconto" value="${escapeHTML(ex.cupom || "")}" ${r.cupom ? "readonly" : ""}>
          ${r.cupom ? `<button type="button" class="btn btn-contorno btn-sm" id="remover-cupom">Remover</button>` : `<button class="btn btn-secundario btn-sm">Aplicar</button>`}</form>
        ${r.cupom ? `<p class="msg msg--ok"><i data-lucide="badge-check"></i> ${escapeHTML(r.cupom.codigo)}: ${escapeHTML(r.cupom.descricao)}</p>` : ""}
        <p class="texto-suave dica-cupom">Teste: BEMVINDA10, VANILLA20, FRETEGRATIS, VERAO10 (expirado).</p>
        <form class="campo-acao" id="form-cep"><label for="cep" class="sr-only">CEP</label><input id="cep" inputmode="numeric" placeholder="Calcular frete: CEP" value="${escapeHTML(ex.cep)}"><button class="btn btn-contorno btn-sm">Calcular</button></form>
        ${opcoesFrete ? `<div class="opcoes-frete" role="radiogroup" aria-label="Opções de frete">${opcoesFrete.map(o => `<label class="opcao-frete"><input type="radio" name="frete" value="${o.id}" ${o.id === (r.freteInfo || {}).id ? "checked" : ""}><span><strong>${o.nome}</strong> <small>${o.prazo}</small></span><b>${r.freteGratisCupom || o.valor === 0 ? "Grátis" : moeda(o.valor)}</b></label>`).join("")}</div><p class="nota-demo">Frete simulado — valores e prazos fictícios.</p>` : ""}
        <dl class="totais">
          <div><dt>Subtotal</dt><dd>${moeda(r.subtotal)}</dd></div>
          ${r.desconto ? `<div class="desconto"><dt>Desconto</dt><dd>- ${moeda(r.desconto)}</dd></div>` : ""}
          <div><dt>Frete</dt><dd>${r.frete === null ? "Calcule acima" : r.frete === 0 ? "Grátis" : moeda(r.frete)}</dd></div>
          ${r.presente ? `<div><dt>Embalagem presente</dt><dd>${moeda(r.presente)}</dd></div>` : ""}
          <div class="total"><dt>Total</dt><dd>${moeda(r.total)}</dd></div>
        </dl>
        <p class="texto-suave">${textoParcela(r.total)} ou <strong>${moeda(r.total * (1 - CONFIG.PIX_DESCONTO))}</strong> no Pix</p>
        <p class="pontos-ganhos"><i data-lucide="gem"></i> Você ganha <strong>${Math.floor(r.total * CONFIG.PONTOS_POR_REAL)} pontos</strong> nesta compra</p>
        <a class="btn btn-primario btn-bloco btn-lg" href="checkout.html">Finalizar compra</a>
        <a class="btn btn-claro btn-bloco" href="catalogo.html">Continuar comprando</a>
      </div>
    </aside>
  </div>
  <section class="secao-curta"><h2 class="titulo-secao">Você também pode gostar</h2><div class="grade-produtos">${recomendarProdutos(null, 4, itens.map(i => i.produtoId)).map(p => cardProduto(p)).join("")}</div></section>`;
  icones();
  mascaraCEP(document.getElementById("cep"));
  const salvarEx = fn => { const e = getExtras(); fn(e); setExtras(e); renderPaginaCarrinho(); };
  document.getElementById("form-cupom").addEventListener("submit", e => {
    e.preventDefault();
    const cod = document.getElementById("cupom").value.trim();
    if (!cod) return toast("Digite um cupom.", "erro");
    const v = validarCupom(cod, r.subtotal);
    toast(v.mensagem, v.ok ? "sucesso" : "erro");
    if (v.ok) salvarEx(x => (x.cupom = v.cupom.codigo));
  });
  const rc = document.getElementById("remover-cupom"); if (rc) rc.addEventListener("click", () => salvarEx(x => (x.cupom = null)));
  document.getElementById("form-cep").addEventListener("submit", e => {
    e.preventDefault();
    const cep = document.getElementById("cep").value;
    if (!calcularFrete(cep, 0)) return toast("CEP inválido. Digite os 8 números.", "erro");
    salvarEx(x => (x.cep = cep));
  });
  alvo.querySelectorAll('input[name="frete"]').forEach(i => i.addEventListener("change", () => salvarEx(x => (x.freteOpcao = i.value))));
  document.getElementById("presente").addEventListener("change", e => salvarEx(x => (x.presente.ativo = e.target.checked)));
  const msg = document.getElementById("msg-presente"); msg.addEventListener("change", () => { const e = getExtras(); e.presente.mensagem = msg.value; setExtras(e); toast("Mensagem salva.", "info"); });
  alvo.querySelectorAll("[data-amostra]").forEach(c => c.addEventListener("change", () => {
    const e = getExtras();
    if (c.checked && e.amostras.length >= 2) { c.checked = false; return toast("Escolha no máximo 2 amostras.", "erro"); }
    e.amostras = c.checked ? [...e.amostras, c.value] : e.amostras.filter(x => x !== c.value);
    setExtras(e); c.closest(".amostra-op").classList.toggle("ativa", c.checked);
  }));
  document.getElementById("limpar-sacola").addEventListener("click", async () => {
    if (await confirmar("Esvaziar sacola", "Deseja remover todos os itens da sacola?", "Esvaziar", true)) { limparCarrinho(); toast("Sacola esvaziada.", "info"); }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  if (window.ACESSO_NEGADO) return;
  renderMiniCarrinho();
  if (document.body.dataset.page === "carrinho") {
    renderPaginaCarrinho();
    document.addEventListener("carrinho-alterado", renderPaginaCarrinho);
  }
});
