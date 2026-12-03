/* =========================================================================
   administrador.js — Área administrativa
   Visão geral, clientes, pedidos, categorias/marcas, configurações,
   produtos e estoque, atendentes, unidades, cupons e banners, relatórios,
   jornada de compra integrada e segurança/auditoria (LGPD).
   ========================================================================= */

document.addEventListener("DOMContentLoaded", () => {
  if (window.ACESSO_NEGADO) return;
  const s = getSessao(); if (!s) return;
  const pg = document.body.dataset.page;
  const acoes = { administrador: paginaAdmin, estoque: paginaEstoque, atendentes: paginaAtendentes, unidades: paginaUnidades, cupons: paginaCupons, relatorios: paginaRelatorios, jornada: paginaJornada, seguranca: paginaSeguranca };
  if (acoes[pg]) { acoes[pg](s); icones(); tabelasResponsivas(); }
});

const adm = () => document.getElementById("conteudo");
/* Paleta dos gráficos (cores da marca) */
const COR = { vinho: "#4A0D1A", vinho2: "#7A1F33", ameixa: "#5E2A45", ameixa2: "#7A3B5C", rose: "#E8B4B8", rose2: "#F3C9CF", dourado: "#C9A45C", nude: "#D9C3B5", cinza: "#A89A9C" };
const PALETA = [COR.vinho, COR.ameixa2, COR.dourado, COR.rose, COR.vinho2, COR.nude, COR.ameixa, COR.cinza];
function grafico(id, config) {
  const el = document.getElementById(id); if (!el) return;
  if (!window.Chart) { el.parentElement.innerHTML = `<p class="texto-suave">Gráfico indisponível (Chart.js não carregou — verifique a conexão).</p>`; return; }
  Chart.defaults.font.family = "Nunito, sans-serif"; Chart.defaults.color = "#6E5E60";
  return new Chart(el, Object.assign({ options: {} }, config, { options: Object.assign({ responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { usePointStyle: true, boxWidth: 8 } } } }, config.options || {}) }));
}
const fakeNum = (seed, min, max) => Math.round(min + semente(seed)() * (max - min));
function badgeAtivo(v) { return v ? `<span class="badge badge--ok">Ativo</span>` : `<span class="badge badge--erro">Inativo</span>`; }

/* =========================================================================
   VISÃO GERAL E SEÇÕES DO administrador.html
   ========================================================================= */
function paginaAdmin(s) {
  const secao = param("secao");
  if (secao === "clientes") return secaoClientes();
  if (secao === "pedidos") return secaoPedidos();
  if (secao === "categorias") return secaoCategorias();
  if (secao === "configuracoes") return secaoConfiguracoes();
  const prods = getProdutos(true), peds = getPedidos();
  const unidades = prods.reduce((t, p) => t + estoqueTotal(p), 0);
  const mes = peds.filter(p => Date.now() - new Date(p.data) < 30 * 864e5);
  const fatMes = mes.reduce((t, p) => t + p.total, 0) + 48650; // base fictícia
  const nMes = mes.length + 214;
  const site = peds.filter(p => p.canal === "site").length, loja = peds.length - site;
  const baixo = prods.filter(p => p.variacoes.some(v => Object.entries(v.estoque).some(([l, n]) => l !== "cd" && n <= 2)));
  const validade = prods.filter(p => new Date(p.validade) - Date.now() < 365 * 864e5 * 1.8).slice(0, 4);
  const abandonados = getClientes().filter(c => c.carrinho.length).length;
  adm().innerHTML = `
    <div class="linha-flex espaco-entre mb-1"><p class="saudacao mb-0">Bem-vinda, <strong>${escapeHTML(s.nome.split(" ")[0])}</strong>. Dados fictícios para demonstração.</p><button class="btn btn-contorno btn-sm" id="restaurar"><i data-lucide="rotate-ccw"></i> Restaurar dados de demonstração</button></div>
    <div class="kpis kpis--6">
      <div class="kpi"><i data-lucide="package"></i><span><strong>${prods.length}</strong>Produtos • ${unidades} un. em estoque</span></div>
      <div class="kpi"><i data-lucide="wallet"></i><span><strong>${moeda(fatMes)}</strong>Faturamento (30 dias)</span></div>
      <div class="kpi"><i data-lucide="receipt"></i><span><strong>${moeda(fatMes / nMes)}</strong>Ticket médio • ${nMes} vendas</span></div>
      <div class="kpi"><i data-lucide="percent"></i><span><strong>3,8%</strong>Conversão do site • ${abandonados} sacolas abertas</span></div>
      <a class="kpi" href="atendentes.html"><i data-lucide="users"></i><span><strong>${getAtendentes().filter(a => a.ativo).length}</strong>Atendentes ativas</span></a>
      <a class="kpi" href="unidades.html"><i data-lucide="store"></i><span><strong>${getLojas(true).length}</strong>Lojas + 1 CD</span></a>
    </div>
    <div class="grade-graficos">
      <section class="card"><h2 class="h3">Vendas dos últimos 12 meses</h2><div class="grafico"><canvas id="g-mensal" aria-label="Gráfico de vendas mensais" role="img"></canvas></div></section>
      <section class="card"><h2 class="h3">Site x loja</h2><div class="grafico"><canvas id="g-canal" role="img" aria-label="Pedidos do site versus vendas em loja"></canvas></div><p class="texto-suave texto-centro">${site} pedidos do site • ${loja} vendas em loja/WhatsApp/Instagram</p></section>
    </div>
    <div class="grade-painel">
      <section class="card"><div class="card__topo"><h2 class="h3"><i data-lucide="alert-triangle"></i> Estoque baixo (≤ 2 un. em alguma loja)</h2><a class="ver-todos" href="estoque.html?filtro=baixo">Ver estoque</a></div>
        <ul class="lista-mini">${baixo.slice(0, 5).map(p => cardMini(p, `<small class="texto-suave">${Object.entries(p.variacoes[0].estoque).filter(([l]) => l !== "cd").map(([l, n]) => `${getLojaPorId(l).nome.split(" ")[1] || l}: ${n}`).join(" • ")}</small>`)).join("") || "<li>Nenhum.</li>"}</ul>
        <h3 class="h3 mt-1"><i data-lucide="calendar-clock"></i> Perto da validade (ilustrativo)</h3><ul class="lista-mini">${validade.map(p => cardMini(p, `<small class="texto-suave">Validade ${dataBR(p.validade)} • lote ${p.lote}</small>`)).join("") || "<li class='texto-suave'>Nenhum.</li>"}</ul></section>
      <section class="card"><h2 class="h3"><i data-lucide="activity"></i> Atividades recentes</h2>
        <ul class="lista-notif">${getEventos().slice(0, 4).map(e => `<li><a href="ficha-cliente.html?id=${e.clienteId}"><i data-lucide="${ICONE_CANAL[e.canal]}"></i><span>${escapeHTML((getClientePorId(e.clienteId) || {}).nome || "")}: ${escapeHTML(e.descricao)}<small>${dataHoraBR(e.data)} • ${ROTULO_CANAL[e.canal]}</small></span></a></li>`).join("")}
        ${getAuditoria().slice(0, 3).map(a => `<li><a href="seguranca.html"><i data-lucide="scroll-text"></i><span>${escapeHTML(a.usuario)} — ${escapeHTML(a.operacao)} (${escapeHTML((getClientePorId(a.clienteId) || {}).nome || "—")})<small>${dataHoraBR(a.data)}</small></span></a></li>`).join("")}</ul></section>
    </div>`;
  const meses = Array.from({ length: 12 }, (_, i) => { const d = new Date(); d.setMonth(d.getMonth() - 11 + i); return d; });
  const pico = m => ({ 4: 1.45, 5: 1.3, 11: 1.8, 10: 1.25 }[m] || 1);
  grafico("g-mensal", { type: "line", data: { labels: meses.map(d => d.toLocaleDateString("pt-BR", { month: "short" })), datasets: [{ label: "Faturamento (R$)", data: meses.map((d, i) => Math.round((38000 + i * 900 + fakeNum("m" + i, 0, 6000)) * pico(d.getMonth()))), borderColor: COR.vinho, backgroundColor: "rgba(232,180,184,.35)", fill: true, tension: .35, pointBackgroundColor: COR.dourado }] }, options: { plugins: { legend: { display: false } }, scales: { y: { ticks: { callback: v => "R$ " + (v / 1000) + "k" } } } } });
  grafico("g-canal", { type: "doughnut", data: { labels: ["Site", "Loja física", "WhatsApp", "Instagram"], datasets: [{ data: [site + 120, peds.filter(p => p.canal === "loja").length + 88, peds.filter(p => p.canal === "whatsapp").length + 40, peds.filter(p => p.canal === "instagram").length + 22], backgroundColor: [COR.vinho, COR.rose, COR.dourado, COR.ameixa2], borderWidth: 2, borderColor: "#fff" }] }, options: { cutout: "62%" } });
  document.getElementById("restaurar").addEventListener("click", async () => {
    if (await confirmar("Restaurar dados de demonstração", "Todos os dados do protótipo (produtos, pedidos, clientes, cupons etc.) voltarão ao estado inicial. Sua sessão será mantida.", "Restaurar", true)) {
      restaurarDadosDemo(); toast("Dados de demonstração restaurados."); setTimeout(() => location.reload(), 700);
    }
  });
}

function secaoClientes() {
  definirTituloPainel("Clientes");
  const desenhar = t => {
    const l = buscarClientes(t);
    document.getElementById("tb-cli").innerHTML = l.map(c => { const n = getPedidos({ clienteId: c.id }); return `<tr><td><strong>${escapeHTML(c.nome)}</strong></td><td>${mascararCPF(c.cpf)}</td><td>${mascararEmail(c.email)}</td><td>${c.lojaOrigem === "site" ? "Site" : escapeHTML((getLojaPorId(c.lojaOrigem) || {}).nome || "—")}</td><td>${n.length} • ${moeda(n.reduce((s, p) => s + p.total, 0))}</td><td><span class="badge badge--dourado">${nivelFidelidade(c.pontosTotais).atual.nome}</span></td><td>${c.consentimentos.marketing ? '<span class="badge badge--ok">Sim</span>' : '<span class="badge">Não</span>'}</td><td><a class="btn btn-contorno btn-sm" href="ficha-cliente.html?id=${c.id}">Ficha</a></td></tr>`; }).join("") || `<tr><td colspan="8">Nenhuma cliente.</td></tr>`;
    tabelasResponsivas();
  };
  adm().innerHTML = `<section class="card"><div class="card__topo"><div class="campo-acao mb-0"><label class="sr-only" for="b-cli">Buscar</label><input id="b-cli" placeholder="Buscar por nome, CPF, telefone ou e-mail"></div><span class="texto-suave">${getClientes().length} clientes • dados mascarados (LGPD)</span></div>
    <div class="tabela-wrap"><table class="tabela"><thead><tr><th>Nome</th><th>CPF</th><th>E-mail</th><th>Origem</th><th>Pedidos</th><th>Nível</th><th>Marketing</th><th></th></tr></thead><tbody id="tb-cli"></tbody></table></div></section>`;
  document.getElementById("b-cli").addEventListener("input", e => desenhar(e.target.value));
  desenhar("");
}

function secaoPedidos() {
  definirTituloPainel("Pedidos");
  const desenhar = () => {
    const st = document.getElementById("f-st").value, cn = document.getElementById("f-cn").value;
    const l = getPedidos().filter(p => (!st || p.status === st) && (!cn || p.canal === cn));
    document.getElementById("tb-ped").innerHTML = l.map(p => `<tr><td><strong>#${p.numero}</strong></td><td>${dataBR(p.data)}</td><td>${escapeHTML(p.clienteId ? (getClientePorId(p.clienteId) || {}).nome : (p.visitante || {}).nome + " (visitante)")}</td><td>${ROTULO_CANAL[p.canal]}</td><td>${moeda(p.total)}</td><td>${ROTULO_PAGAMENTO[p.pagamento.tipo]}</td><td><label class="sr-only" for="st-${p.numero}">Status</label><select class="input input--xs" id="st-${p.numero}" data-st="${p.numero}">${(p.entrega.tipo === "envio" ? ETAPAS_ENVIO : ETAPAS_RETIRADA).concat("cancelado").map(e => `<option value="${e}" ${e === p.status ? "selected" : ""}>${ROTULO_STATUS_PEDIDO[e]}</option>`).join("")}</select></td></tr>`).join("") || `<tr><td colspan="7">Nenhum pedido.</td></tr>`;
    tabelasResponsivas();
  };
  adm().innerHTML = `<section class="card"><div class="card__topo"><div class="linha-flex"><label class="sr-only" for="f-st">Status</label><select id="f-st" class="input input--sm"><option value="">Todos os status</option>${Object.entries(ROTULO_STATUS_PEDIDO).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select><label class="sr-only" for="f-cn">Canal</label><select id="f-cn" class="input input--sm"><option value="">Todos os canais</option>${Object.entries(ROTULO_CANAL).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></div><span class="texto-suave">Altere o status para simular o avanço do pedido (a cliente vê na área dela).</span></div>
    <div class="tabela-wrap"><table class="tabela"><thead><tr><th>Pedido</th><th>Data</th><th>Cliente</th><th>Canal</th><th>Total</th><th>Pagamento</th><th>Status</th></tr></thead><tbody id="tb-ped"></tbody></table></div></section>`;
  adm().addEventListener("change", e => {
    if (e.target.id === "f-st" || e.target.id === "f-cn") return desenhar();
    const sel = e.target.closest("[data-st]"); if (!sel) return;
    const p = getPedidoPorNumero(sel.dataset.st); p.status = sel.value;
    if (!p.historico.some(h => h.etapa === sel.value)) p.historico.push({ etapa: sel.value, data: new Date().toISOString(), responsavel: getSessao().nome });
    salvarPedido(p);
    if (p.clienteId) adicionarNotificacao(p.clienteId, `Seu pedido #${p.numero}: ${ROTULO_STATUS_PEDIDO[sel.value]}.`, "meus-pedidos.html?pedido=" + p.numero);
    toast(`Pedido #${p.numero} atualizado.`);
  });
  desenhar();
}

function secaoCategorias() {
  definirTituloPainel("Categorias e marcas");
  const desenhar = () => {
    adm().innerHTML = `<div class="grade-painel">
      <section class="card"><div class="card__topo"><h2 class="h3">Categorias</h2><button class="btn btn-primario btn-sm" data-nova="cat"><i data-lucide="plus"></i> Nova</button></div>
        <div class="tabela-wrap"><table class="tabela"><thead><tr><th>Categoria</th><th>Subcategorias</th><th>Produtos</th><th></th></tr></thead><tbody>${getCategorias().map(c => `<tr><td><span class="linha-flex"><i data-lucide="${c.icone}"></i>${escapeHTML(c.nome)}</span></td><td>${c.subcategorias.map(escapeHTML).join(", ")}</td><td>${getProdutos(true).filter(p => p.categoria === c.id).length}</td><td><button class="btn-icone" data-ed-cat="${c.id}" aria-label="Editar ${escapeHTML(c.nome)}"><i data-lucide="pencil"></i></button></td></tr>`).join("")}</tbody></table></div></section>
      <section class="card"><div class="card__topo"><h2 class="h3">Marcas</h2><button class="btn btn-primario btn-sm" data-nova="marca"><i data-lucide="plus"></i> Nova</button></div>
        <div class="tabela-wrap"><table class="tabela"><thead><tr><th>Marca</th><th>Origem</th><th>Linhas</th><th>Produtos</th><th></th></tr></thead><tbody>${getMarcas().map(m => `<tr><td><span class="linha-flex"><span class="mini-marca">${escapeHTML(m.sigla)}</span>${escapeHTML(m.nome)}</span></td><td>${escapeHTML(m.origem)}</td><td>${m.linhas.map(escapeHTML).join(", ")}</td><td>${getProdutos(true).filter(p => p.marca === m.id).length}</td><td><button class="btn-icone" data-ed-marca="${m.id}" aria-label="Editar ${escapeHTML(m.nome)}"><i data-lucide="pencil"></i></button></td></tr>`).join("")}</tbody></table></div>
        <p class="nota-demo">Marcas fictícias. Uso de marcas reais depende de autorização (AINDA EM DEFINIÇÃO).</p></section></div>`;
    icones(); tabelasResponsivas();
  };
  adm().addEventListener("click", e => {
    const ec = e.target.closest("[data-ed-cat]"), em = e.target.closest("[data-ed-marca]"), nv = e.target.closest("[data-nova]");
    if (ec || (nv && nv.dataset.nova === "cat")) {
      const c = ec ? getCategoriaPorId(ec.dataset.edCat) : { id: "", nome: "", icone: "sparkles", subtitulo: "", descricao: "", subcategorias: [] };
      abrirModal({ titulo: ec ? "Editar categoria" : "Nova categoria", html: `<div class="campo"><label for="c-nome">Nome</label><input id="c-nome" value="${escapeHTML(c.nome)}"></div><div class="campo"><label for="c-sub">Subcategorias (separadas por vírgula)</label><input id="c-sub" value="${escapeHTML(c.subcategorias.join(", "))}"></div><div class="campo"><label for="c-desc">Descrição</label><textarea id="c-desc">${escapeHTML(c.descricao)}</textarea></div><div class="campo"><label for="c-ico">Ícone (Lucide)</label><input id="c-ico" value="${escapeHTML(c.icone)}"></div>`,
        acoes: [{ texto: "Cancelar" }, { texto: "Salvar", classe: "btn-primario", acao: f => { const nome = document.getElementById("c-nome").value.trim(); if (!nome) return toast("Informe o nome.", "erro"); Object.assign(c, { id: c.id || nome.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\W+/g, "-"), nome, subtitulo: c.subtitulo || "", subcategorias: document.getElementById("c-sub").value.split(",").map(x => x.trim()).filter(Boolean), descricao: document.getElementById("c-desc").value, icone: document.getElementById("c-ico").value || "sparkles" }); salvarCategoria(c); f(); toast("Categoria salva."); desenhar(); } }] });
    }
    if (em || (nv && nv.dataset.nova === "marca")) {
      const m = em ? getMarcaPorId(em.dataset.edMarca) : { id: "", nome: "", sigla: "", origem: "", tipo: "importado", descricao: "", linhas: [] };
      abrirModal({ titulo: em ? "Editar marca" : "Nova marca", html: `<div class="campos-2"><div class="campo"><label for="m-nome">Nome</label><input id="m-nome" value="${escapeHTML(m.nome)}"></div><div class="campo"><label for="m-sig">Sigla (logo em texto)</label><input id="m-sig" maxlength="4" value="${escapeHTML(m.sigla)}"></div></div><div class="campos-2"><div class="campo"><label for="m-ori">Origem</label><input id="m-ori" value="${escapeHTML(m.origem)}"></div><div class="campo"><label for="m-tipo">Tipo</label><select id="m-tipo"><option value="importado">Importado</option><option value="nacional" ${m.tipo === "nacional" ? "selected" : ""}>Nacional</option></select></div></div><div class="campo"><label for="m-lin">Linhas (vírgula)</label><input id="m-lin" value="${escapeHTML(m.linhas.join(", "))}"></div><div class="campo"><label for="m-desc">Descrição</label><textarea id="m-desc">${escapeHTML(m.descricao)}</textarea></div>`,
        acoes: [{ texto: "Cancelar" }, { texto: "Salvar", classe: "btn-primario", acao: f => { const nome = document.getElementById("m-nome").value.trim(); if (!nome) return toast("Informe o nome.", "erro"); Object.assign(m, { id: m.id || nome.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\W+/g, "-"), nome, sigla: document.getElementById("m-sig").value || nome.slice(0, 2).toUpperCase(), origem: document.getElementById("m-ori").value, tipo: document.getElementById("m-tipo").value, linhas: document.getElementById("m-lin").value.split(",").map(x => x.trim()).filter(Boolean), descricao: document.getElementById("m-desc").value }); salvarMarca(m); f(); toast("Marca salva."); desenhar(); } }] });
    }
  });
  desenhar();
}

function secaoConfiguracoes() {
  definirTituloPainel("Configurações");
  adm().innerHTML = `<form class="card" id="f-cfg"><h2 class="h3"><i data-lucide="settings"></i> Regras comerciais</h2><p class="texto-suave">Valores fictícios — regras reais AINDA EM DEFINIÇÃO. As alterações valem para todo o site neste navegador.</p>
    <div class="campos-3"><div class="campo"><label for="cf-frete">Frete grátis a partir de (R$)</label><input id="cf-frete" type="number" min="0" step="1" value="${CONFIG.FRETE_GRATIS_MIN}"></div>
    <div class="campo"><label for="cf-parc">Parcelas sem juros (máx.)</label><input id="cf-parc" type="number" min="1" max="24" value="${CONFIG.PARCELAS_MAX}"></div>
    <div class="campo"><label for="cf-pmin">Parcela mínima (R$)</label><input id="cf-pmin" type="number" min="1" value="${CONFIG.PARCELA_MINIMA}"></div></div>
    <div class="campos-3"><div class="campo"><label for="cf-pix">Desconto no Pix (%)</label><input id="cf-pix" type="number" min="0" max="50" value="${Math.round(CONFIG.PIX_DESCONTO * 100)}"></div>
    <div class="campo"><label for="cf-pts">Pontos por R$ 1</label><input id="cf-pts" type="number" min="0" step="0.5" value="${CONFIG.PONTOS_POR_REAL}"></div>
    <div class="campo"><label for="cf-emb">Embalagem presente (R$)</label><input id="cf-emb" type="number" min="0" step="0.1" value="${CONFIG.EMBALAGEM_PRESENTE}"></div></div>
    <div class="campo"><label for="cf-anun">Mensagens da barra de anúncio (uma por linha)</label><textarea id="cf-anun" rows="4">${escapeHTML(CONFIG.ANUNCIOS.join("\n"))}</textarea></div>
    <div class="linha-flex"><button class="btn btn-primario">Salvar configurações</button><button type="button" class="btn btn-claro" id="cf-reset">Voltar ao padrão</button></div></form>`;
  document.getElementById("f-cfg").addEventListener("submit", e => {
    e.preventDefault();
    const v = id => +document.getElementById(id).value;
    if (v("cf-parc") < 1 || v("cf-frete") < 0) return toast("Verifique os valores.", "erro");
    DB.set("configLoja", { FRETE_GRATIS_MIN: v("cf-frete"), PARCELAS_MAX: v("cf-parc"), PARCELA_MINIMA: v("cf-pmin"), PIX_DESCONTO: v("cf-pix") / 100, PONTOS_POR_REAL: v("cf-pts"), EMBALAGEM_PRESENTE: v("cf-emb"), ANUNCIOS: document.getElementById("cf-anun").value.split("\n").map(x => x.trim()).filter(Boolean) });
    toast("Configurações salvas!"); setTimeout(() => location.reload(), 600);
  });
  document.getElementById("cf-reset").addEventListener("click", () => { DB.set("configLoja", {}); toast("Configurações padrão restauradas.", "info"); setTimeout(() => location.reload(), 600); });
}

/* =========================================================================
   PRODUTOS E ESTOQUE (admin: gestão completa • atendente: consulta e reserva)
   ========================================================================= */
function paginaEstoque(s) {
  const ehAdmin = s.perfil === "administrador";
  definirTituloPainel(ehAdmin ? "Produtos e estoque" : "Estoque");
  const lojas = getLojas();
  const statusEst = n => n === 0 ? `<span class="badge badge--erro">Esgotado</span>` : n <= 3 ? `<span class="badge badge--aviso">Baixo</span>` : `<span class="badge badge--ok">Disponível</span>`;
  adm().innerHTML = `
    <section class="card"><div class="card__topo">
      <div class="linha-flex"><label class="sr-only" for="e-busca">Buscar</label><input id="e-busca" class="input input--sm" placeholder="Nome, marca ou SKU">
        <label class="sr-only" for="e-cat">Categoria</label><select id="e-cat" class="input input--sm"><option value="">Todas as categorias</option>${getCategorias().map(c => `<option value="${c.id}">${c.nome}</option>`).join("")}</select>
        <label class="sr-only" for="e-filtro">Situação</label><select id="e-filtro" class="input input--sm"><option value="">Todas as situações</option><option value="baixo" ${param("filtro") === "baixo" ? "selected" : ""}>Estoque baixo</option><option value="esgotado">Esgotados</option>${ehAdmin ? `<option value="inativo">Inativos</option>` : ""}</select></div>
      ${ehAdmin ? `<button class="btn btn-primario btn-sm" id="novo-prod"><i data-lucide="plus"></i> Cadastrar produto</button>` : `<span class="texto-suave">Sua loja: <strong>${escapeHTML(getLojaPorId(s.lojaId).nome)}</strong></span>`}
    </div>
    <div class="tabela-wrap"><table class="tabela"><thead><tr><th>Produto</th><th>SKU</th><th>Preço</th>${lojas.map(l => `<th title="${escapeHTML(l.nome)}">${escapeHTML(l.nome.replace("Loja ", "").replace("Centro de Distribuição", "CD"))}</th>`).join("")}<th>Total</th><th>Status</th><th><span class="sr-only">Ações</span></th></tr></thead><tbody id="tb-est"></tbody></table></div>
    ${ehAdmin ? "" : `<p class="nota-demo">Reservas ficam registradas por 24h (demonstrativo).</p>`}</section>`;
  const desenhar = () => {
    const t = document.getElementById("e-busca").value.toLowerCase(), cat = document.getElementById("e-cat").value, fl = document.getElementById("e-filtro").value;
    const l = getProdutos(true).filter(p => (ehAdmin || p.status === "ativo") && (!t || (p.nome + p.sku + getMarcaPorId(p.marca).nome).toLowerCase().includes(t)) && (!cat || p.categoria === cat)
      && (fl !== "baixo" || p.variacoes.some(v => Object.entries(v.estoque).some(([k, n]) => k !== "cd" && n <= 3))) && (fl !== "esgotado" || estoqueTotal(p) === 0) && (fl !== "inativo" || p.status !== "ativo"));
    document.getElementById("tb-est").innerHTML = l.map(p => {
      const v = precoBase(p), total = estoqueTotal(p), minha = s.lojaId ? estoqueTotal(p, s.lojaId) : total;
      return `<tr class="${p.status !== "ativo" ? "inativo" : ""}"><td><div class="celula-produto"><img src="${imagemProduto(p)}" alt=""><span><strong>${escapeHTML(p.nome)}</strong><br><small class="texto-suave">${escapeHTML(getMarcaPorId(p.marca).nome)} • ${p.variacoes.length} var.</small>${p.destaque ? ' <span class="badge badge--dourado">Destaque</span>' : ""}</span></div></td><td>${p.sku}</td><td>${moeda(v.preco)}${v.precoAntigo ? `<br><s class="texto-suave">${moeda(v.precoAntigo)}</s>` : ""}</td>${lojas.map(lj => { const n = estoqueTotal(p, lj.id); return `<td class="${n === 0 ? "negativo" : n <= 3 ? "alerta" : ""}${lj.id === s.lojaId ? " destaque-col" : ""}">${n}</td>`; }).join("")}<td><strong>${total}</strong></td><td>${p.status !== "ativo" ? '<span class="badge">Inativo</span>' : statusEst(minha)}</td>
        <td><div class="acoes">${ehAdmin ? `<button class="btn-icone" data-ed="${p.id}" aria-label="Editar ${escapeHTML(p.nome)}" title="Editar"><i data-lucide="pencil"></i></button><button class="btn-icone" data-dup="${p.id}" aria-label="Duplicar" title="Duplicar"><i data-lucide="copy"></i></button><button class="btn-icone" data-tog="${p.id}" aria-label="${p.status === "ativo" ? "Desativar" : "Ativar"}" title="${p.status === "ativo" ? "Desativar" : "Ativar"}"><i data-lucide="${p.status === "ativo" ? "eye-off" : "eye"}"></i></button><button class="btn-icone" data-del="${p.id}" aria-label="Excluir" title="Excluir"><i data-lucide="trash-2"></i></button>` : `<button class="btn btn-contorno btn-sm" data-res="${p.id}" ${minha ? "" : "disabled"}>Reservar</button>`}<a class="btn-icone" href="produto.html?id=${p.id}" target="_blank" aria-label="Ver na loja" title="Ver na loja"><i data-lucide="external-link"></i></a></div></td></tr>`;
    }).join("") || `<tr><td colspan="${lojas.length + 6}">Nenhum produto encontrado.</td></tr>`;
    icones(); tabelasResponsivas();
  };
  ["e-busca", "e-cat", "e-filtro"].forEach(id => document.getElementById(id).addEventListener(id === "e-busca" ? "input" : "change", desenhar));
  adm().addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.id === "novo-prod") formProduto(null, desenhar);
    if (b.dataset.ed) formProduto(getProdutoPorId(b.dataset.ed), desenhar);
    if (b.dataset.dup) { const p = JSON.parse(JSON.stringify(getProdutoPorId(b.dataset.dup))); p.id = uid("p"); p.sku += "-C"; p.nome += " (cópia)"; p.variacoes.forEach((v, i) => (v.id = p.id + "-v" + (i + 1))); p.status = "inativo"; salvarProduto(p); toast("Produto duplicado (inativo até revisão)."); desenhar(); }
    if (b.dataset.tog) { const p = getProdutoPorId(b.dataset.tog); p.status = p.status === "ativo" ? "inativo" : "ativo"; salvarProduto(p); toast(p.status === "ativo" ? "Produto ativado — já aparece na vitrine." : "Produto desativado — removido da vitrine.", "info"); desenhar(); }
    if (b.dataset.del) { const p = getProdutoPorId(b.dataset.del); if (await confirmar("Excluir produto", `Excluir “${escapeHTML(p.nome)}”? Esta ação não pode ser desfeita (demonstrativo — use “Restaurar dados” para voltar).`, "Excluir", true)) { excluirProduto(p.id); toast("Produto excluído.", "info"); desenhar(); } }
    if (b.dataset.res) {
      const p = getProdutoPorId(b.dataset.res); const cl = buscarClientes("", s.lojaId);
      abrirModal({ titulo: "Reservar para cliente", html: `<p><strong>${escapeHTML(p.nome)}</strong></p><div class="campo"><label for="rv-var">Variação</label><select id="rv-var">${p.variacoes.map(v => `<option value="${v.id}" ${estoqueVariacao(v, s.lojaId) ? "" : "disabled"}>${escapeHTML(v.rotulo)} (${estoqueVariacao(v, s.lojaId)} na loja)</option>`).join("")}</select></div><div class="campo"><label for="rv-cli">Cliente</label><select id="rv-cli">${cl.map(c => `<option value="${c.id}">${escapeHTML(c.nome)}</option>`).join("")}</select></div>`,
        acoes: [{ texto: "Cancelar" }, { texto: "Reservar", classe: "btn-primario", acao: f => { const vid = document.getElementById("rv-var").value, cid = document.getElementById("rv-cli").value; baixarEstoque(p.id, vid, s.lojaId, 1); salvarAgendamento({ id: uid("ag"), tipo: "retirada", clienteId: cid, lojaId: s.lojaId, atendenteId: s.id, data: dt(-1).slice(0, 10), hora: "18:00", interesse: "Reserva: " + p.nome, status: "agendada", obs: "Reserva por 24h" }); adicionarEventoJornada({ clienteId: cid, canal: "loja", lojaId: s.lojaId, tipo: "carrinho", descricao: `${s.nome} reservou ${p.nome} para retirada.` }); adicionarNotificacao(cid, `Reservamos ${p.nome} para você na ${getLojaPorId(s.lojaId).nome} por 24h.`, "minhas-amostras.html"); f(); toast("Produto reservado e retirada agendada para amanhã."); desenhar(); } }] });
    }
  });
  desenhar();
}

/** Formulário completo de produto (cadastrar/editar) */
function formProduto(p, aoSalvar) {
  const novo = !p;
  p = p ? JSON.parse(JSON.stringify(p)) : { id: uid("p"), sku: "SKU-" + Date.now().toString().slice(-6), nome: "", marca: getMarcas()[0].id, linha: "", categoria: "perfumes", subcategoria: "", variacoes: [{ id: "", rotulo: "100 ml", preco: 0, precoAntigo: null, cor: null, estoque: { l1: 0, l2: 0, l3: 0, cd: 0 } }], tipoVariacao: "volume", formato: "perfume", cor: "#E8B4B8", descricao: "", modoUso: "", ingredientes: "", familia: "", notas: null, concentracao: "", fixacao: null, projecao: null, ocasioes: [], estacoes: [], publico: "feminino", tipoPele: [], textura: "", ativos: [], beneficios: [], selos: [], rituais: [], itensKit: [], amostra: false, avaliacao: 5, numAvaliacoes: 0, vendidos: 0, vistos: 0, favoritados: 0, destaque: false, status: "ativo", origem: "", fabricante: "", registro: "AINDA EM DEFINIÇÃO", lote: "", validade: "2028-12-31", criadoEm: new Date().toISOString() };
  const linhaVar = (v, i) => `<tr data-vi="${i}"><td><input class="input input--xs" data-f="rotulo" value="${escapeHTML(v.rotulo)}" aria-label="Rótulo"></td><td><input class="input input--xs" type="number" step="0.01" data-f="preco" value="${v.precoAntigo || v.preco}" aria-label="Preço"></td><td><input class="input input--xs" type="number" step="0.01" data-f="promo" value="${v.precoAntigo ? v.preco : ""}" aria-label="Preço promocional"></td><td><input class="input input--xs" type="color" data-f="cor" value="${v.cor || p.cor}" aria-label="Cor"></td>${["l1", "l2", "l3", "cd"].map(l => `<td><input class="input input--xs" type="number" min="0" data-f="est-${l}" value="${v.estoque[l] || 0}" aria-label="Estoque ${l}"></td>`).join("")}<td><button type="button" class="btn-icone" data-rmv="${i}" aria-label="Remover variação"><i data-lucide="x"></i></button></td></tr>`;
  const sel = (id, ops, atual) => `<select id="${id}">${ops.map(([v, t]) => `<option value="${escapeHTML(v)}" ${v === atual ? "selected" : ""}>${escapeHTML(t)}</option>`).join("")}</select>`;
  const chk = (nome, ops, atuais) => ops.map(([v, t]) => `<label class="chip-check"><input type="checkbox" name="${nome}" value="${v}" ${atuais.includes(v) ? "checked" : ""}><span>${t}</span></label>`).join("");
  const m = abrirModal({ titulo: novo ? "Cadastrar produto" : "Editar produto", largura: "modal--tela", html: `
    <form id="f-prod" class="form-produto" novalidate>
      <div class="form-produto__img"><img id="fp-prev" src="${imagemProduto(p)}" alt="Prévia"><div class="campos-2"><div class="campo"><label for="fp-formato">Formato (foto simulada)</label>${sel("fp-formato", [["perfume", "Frasco de perfume"], ["spray", "Body splash"], ["tubo", "Tubo"], ["pote", "Pote"], ["conta-gotas", "Conta-gotas"], ["frasco", "Frasco pump"], ["batom", "Batom/gloss"], ["paleta", "Paleta"], ["caixa", "Caixa/kit"], ["bolsa", "Bolsa"]], p.formato)}</div><div class="campo"><label for="fp-cor">Cor</label><input type="color" id="fp-cor" value="${p.cor}"></div></div><p class="nota-demo">Fotos oficiais: AINDA EM DEFINIÇÃO. A ilustração é gerada a partir do formato e da cor.</p>
        <fieldset><legend>Vitrine</legend>${chk("vit", [["destaque", "Destaque na home"], ["lancamento", "Lançamento"], ["mais-vendido", "Mais vendido"], ["edicao-limitada", "Edição limitada"], ["amostra", "Disponível p/ amostra"]], [...p.selos, p.destaque ? "destaque" : "", p.amostra ? "amostra" : ""])}</fieldset>
        <div class="campo"><label for="fp-status">Status</label>${sel("fp-status", [["ativo", "Ativo (visível na loja)"], ["inativo", "Inativo"]], p.status)}</div></div>
      <div class="form-produto__dados">
        <div class="campos-3"><div class="campo"><label for="fp-marca">Marca</label>${sel("fp-marca", getMarcas().map(x => [x.id, x.nome]), p.marca)}</div><div class="campo"><label for="fp-linha">Linha</label><input id="fp-linha" value="${escapeHTML(p.linha)}" list="lst-linhas"><datalist id="lst-linhas">${[...new Set(getMarcas().flatMap(x => x.linhas))].map(l => `<option value="${escapeHTML(l)}">`).join("")}</datalist></div><div class="campo"><label for="fp-sku">SKU</label><input id="fp-sku" value="${escapeHTML(p.sku)}"></div></div>
        <div class="campos-3"><div class="campo"><label for="fp-cat">Categoria</label>${sel("fp-cat", getCategorias().map(c => [c.id, c.nome]), p.categoria)}</div><div class="campo"><label for="fp-sub">Subcategoria</label><input id="fp-sub" value="${escapeHTML(p.subcategoria)}"></div><div class="campo"><label for="fp-pub">Público</label>${sel("fp-pub", [["feminino", "Feminino"], ["masculino", "Masculino"], ["unissex", "Unissex"]], p.publico)}</div></div>
        <div class="campo"><label for="fp-nome">Nome do produto *</label><input id="fp-nome" value="${escapeHTML(p.nome)}"></div>
        <div class="campo"><label for="fp-desc">Descrição</label><textarea id="fp-desc" rows="3">${escapeHTML(p.descricao)}</textarea></div>
        <h3 class="h3">Variações, preços e estoque por loja</h3>
        <div class="campo"><label for="fp-tv">Tipo de variação</label>${sel("fp-tv", [["volume", "Volume/tamanho"], ["cor", "Cor"]], p.tipoVariacao)}</div>
        <div class="tabela-wrap"><table class="tabela tabela--form"><thead><tr><th>Rótulo</th><th>Preço</th><th>Promo</th><th>Cor</th><th>Centro</th><th>Shopping</th><th>Quiosque</th><th>CD</th><th></th></tr></thead><tbody id="fp-vars">${p.variacoes.map(linhaVar).join("")}</tbody></table></div>
        <button type="button" class="btn btn-claro btn-sm" id="fp-addvar"><i data-lucide="plus"></i> Adicionar variação</button>
        <details class="filtro" open><summary>Fragrância</summary>
          <div class="campos-3"><div class="campo"><label for="fp-fam">Família olfativa</label>${sel("fp-fam", [["", "—"], ...FAMILIAS_ADM.map(f => [f, f])], p.familia || "")}</div><div class="campo"><label for="fp-conc">Concentração</label>${sel("fp-conc", [["", "—"], ["Parfum", "Parfum"], ["Eau de Parfum", "Eau de Parfum"], ["Eau de Toilette", "Eau de Toilette"], ["Body Splash", "Body Splash"], ["Colônia", "Colônia"]], p.concentracao || "")}</div><div class="campo"><label for="fp-fix">Fixação / Projeção (1–5)</label><div class="campo-acao"><input id="fp-fix" type="number" min="1" max="5" value="${p.fixacao || ""}" aria-label="Fixação"><input id="fp-proj" type="number" min="1" max="5" value="${p.projecao || ""}" aria-label="Projeção"></div></div></div>
          <div class="campos-3"><div class="campo"><label for="fp-n1">Notas de topo</label><input id="fp-n1" value="${escapeHTML(p.notas ? p.notas.topo : "")}"></div><div class="campo"><label for="fp-n2">Coração</label><input id="fp-n2" value="${escapeHTML(p.notas ? p.notas.coracao : "")}"></div><div class="campo"><label for="fp-n3">Fundo</label><input id="fp-n3" value="${escapeHTML(p.notas ? p.notas.fundo : "")}"></div></div>
          <fieldset><legend>Ocasiões</legend>${chk("oc", [["dia", "Dia"], ["noite", "Noite"], ["trabalho", "Trabalho"], ["encontro", "Encontro"], ["verao", "Verão"], ["inverno", "Inverno"]], p.ocasioes)}</fieldset></details>
        <details class="filtro"><summary>Cuidados com a pele</summary>
          <div class="campos-3"><div class="campo"><label for="fp-pele">Tipos de pele (vírgula)</label><input id="fp-pele" value="${escapeHTML(p.tipoPele.join(", "))}"></div><div class="campo"><label for="fp-tex">Textura</label><input id="fp-tex" value="${escapeHTML(p.textura || "")}"></div><div class="campo"><label for="fp-ativos">Ativos (vírgula)</label><input id="fp-ativos" value="${escapeHTML(p.ativos.join(", "))}"></div></div>
          <div class="campo"><label for="fp-ben">Benefícios (vírgula)</label><input id="fp-ben" value="${escapeHTML(p.beneficios.join(", "))}"></div></details>
        <details class="filtro"><summary>Uso, composição, selos e lote</summary>
          <div class="campo"><label for="fp-uso">Modo de uso</label><textarea id="fp-uso" rows="2">${escapeHTML(p.modoUso)}</textarea></div>
          <div class="campo"><label for="fp-ing">Ingredientes</label><textarea id="fp-ing" rows="2">${escapeHTML(p.ingredientes)}</textarea></div>
          <fieldset><legend>Selos</legend>${chk("selo", [["vegano", "Vegano"], ["cruelty-free", "Cruelty free"]], p.selos)}</fieldset>
          <div class="campos-2"><div class="campo"><label for="fp-lote">Lote (ilustrativo)</label><input id="fp-lote" value="${escapeHTML(p.lote)}"></div><div class="campo"><label for="fp-val">Validade (ilustrativa)</label><input id="fp-val" type="date" value="${p.validade}"></div></div></details>
      </div>
    </form>`,
    acoes: [{ texto: "Cancelar" }, { texto: novo ? "Cadastrar produto" : "Salvar alterações", classe: "btn-primario", acao: f => { if (salvarForm()) { f(); aoSalvar(); } } }]
  });
  const el = m.el, g = id => el.querySelector("#" + id);
  const lerVars = () => [...el.querySelectorAll("#fp-vars tr")].map((tr, i) => {
    const q = k => tr.querySelector(`[data-f="${k}"]`).value;
    const preco = +q("preco"), promo = +q("promo");
    return { id: p.id + "-v" + (i + 1), rotulo: q("rotulo").trim(), preco: promo && promo < preco ? promo : preco, precoAntigo: promo && promo < preco ? preco : null, cor: g("fp-tv").value === "cor" ? q("cor") : null, estoque: { l1: +q("est-l1"), l2: +q("est-l2"), l3: +q("est-l3"), cd: +q("est-cd") } };
  });
  const prev = () => { g("fp-prev").src = imagemProduto({ id: "prev" + Date.now(), marca: g("fp-marca").value, linha: g("fp-linha").value, formato: g("fp-formato").value, cor: g("fp-cor").value }); };
  ["fp-formato", "fp-cor", "fp-marca", "fp-linha"].forEach(id => g(id).addEventListener("input", prev));
  g("fp-addvar").addEventListener("click", () => { const n = el.querySelectorAll("#fp-vars tr").length; g("fp-vars").insertAdjacentHTML("beforeend", linhaVar({ rotulo: "", preco: 0, precoAntigo: null, cor: null, estoque: {} }, n)); icones(); });
  el.addEventListener("click", e => { const r = e.target.closest("[data-rmv]"); if (r) { if (el.querySelectorAll("#fp-vars tr").length === 1) return toast("O produto precisa de ao menos uma variação.", "erro"); r.closest("tr").remove(); } });
  function salvarForm() {
    const nome = g("fp-nome").value.trim();
    const vars = lerVars();
    if (nome.length < 3) { toast("Informe o nome do produto.", "erro"); g("fp-nome").focus(); return false; }
    if (vars.some(v => !v.rotulo || !(v.preco > 0))) { toast("Preencha rótulo e preço de todas as variações.", "erro"); return false; }
    if (getProdutos(true).some(x => x.sku === g("fp-sku").value.trim() && x.id !== p.id)) { toast("Já existe um produto com esse SKU.", "erro"); return false; }
    const cks = n => [...el.querySelectorAll(`input[name="${n}"]:checked`)].map(i => i.value);
    const lista = s => s.split(",").map(x => x.trim()).filter(Boolean);
    const vit = cks("vit");
    const marca = getMarcaPorId(g("fp-marca").value);
    const selos = [...vit.filter(v => ["lancamento", "mais-vendido", "edicao-limitada"].includes(v)), ...cks("selo"), marca.tipo === "importado" ? "importado" : "nacional"];
    if (vars.some(v => v.precoAntigo)) selos.push("oferta");
    if (g("fp-cat").value === "kits") selos.push("kit");
    const n1 = g("fp-n1").value.trim();
    Object.assign(p, {
      nome, sku: g("fp-sku").value.trim(), marca: marca.id, linha: g("fp-linha").value.trim() || "Essentials", categoria: g("fp-cat").value, subcategoria: g("fp-sub").value.trim() || getCategoriaPorId(g("fp-cat").value).subcategorias[0],
      publico: g("fp-pub").value, descricao: g("fp-desc").value.trim() || `${nome} da ${marca.nome}.`, tipoVariacao: g("fp-tv").value, variacoes: vars, formato: g("fp-formato").value, cor: g("fp-cor").value,
      familia: g("fp-fam").value || null, concentracao: g("fp-conc").value || null, fixacao: +g("fp-fix").value || null, projecao: +g("fp-proj").value || null,
      notas: n1 ? { topo: n1, coracao: g("fp-n2").value.trim(), fundo: g("fp-n3").value.trim() } : null, ocasioes: cks("oc"),
      tipoPele: lista(g("fp-pele").value), textura: g("fp-tex").value, ativos: lista(g("fp-ativos").value), beneficios: lista(g("fp-ben").value),
      modoUso: g("fp-uso").value || TEXTOS_CATEGORIA[g("fp-cat").value].uso, ingredientes: g("fp-ing").value || TEXTOS_CATEGORIA[g("fp-cat").value].ing,
      selos: [...new Set(selos)], destaque: vit.includes("destaque"), amostra: vit.includes("amostra"), status: g("fp-status").value, lote: g("fp-lote").value, validade: g("fp-val").value,
      origem: marca.origem, fabricante: marca.nome + " (AINDA EM DEFINIÇÃO)", rituais: p.rituais.length ? p.rituais : ALVOS_RITUAL[g("fp-cat").value]
    });
    salvarProduto(p);
    toast(novo ? "Produto cadastrado! Ele já aparece na vitrine, no catálogo e na página da marca." : "Produto atualizado.");
    return true;
  }
}
const FAMILIAS_ADM = ["floral", "frutado", "amadeirado", "oriental/âmbar", "cítrico", "gourmand", "aquático"];

/* =========================================================================
   ATENDENTES
   ========================================================================= */
function paginaAtendentes() {
  const desenhar = () => {
    const l = getAtendentes();
    adm().innerHTML = `<section class="card"><div class="card__topo"><p class="mb-0"><strong>${l.length}</strong> atendentes • ${l.filter(a => a.ativo).length} ativas</p><button class="btn btn-primario btn-sm" id="nova-at"><i data-lucide="user-plus"></i> Cadastrar atendente</button></div>
      <div class="tabela-wrap"><table class="tabela"><thead><tr><th>Nome</th><th>Loja</th><th>E-mail</th><th>Meta mensal</th><th>Vendas (30d)</th><th>Status</th><th><span class="sr-only">Ações</span></th></tr></thead><tbody>${l.map(a => { const v = getPedidos({ atendenteId: a.id }).filter(p => Date.now() - new Date(p.data) < 30 * 864e5).reduce((t, p) => t + p.total, 0); return `<tr><td><span class="linha-flex"><span class="avatar avatar--sm">${iniciais(a.nome)}</span><strong>${escapeHTML(a.nome)}</strong></span></td><td>${escapeHTML(getLojaPorId(a.lojaId).nome)}</td><td>${escapeHTML(a.email)}</td><td>${moeda(a.meta)}</td><td>${moeda(v)}</td><td>${badgeAtivo(a.ativo)}</td><td><div class="acoes"><button class="btn-icone" data-ver="${a.id}" aria-label="Consultar" title="Consultar"><i data-lucide="eye"></i></button><button class="btn-icone" data-ed="${a.id}" aria-label="Editar" title="Editar"><i data-lucide="pencil"></i></button><button class="btn btn-sm ${a.ativo ? "btn-claro" : "btn-contorno"}" data-tog="${a.id}">${a.ativo ? "Desativar acesso" : "Ativar acesso"}</button></div></td></tr>`; }).join("")}</tbody></table></div></section>`;
    icones(); tabelasResponsivas();
  };
  const form = a => {
    const novo = !a; a = a || { id: uid("a"), nome: "", email: "", senha: "123456", cpf: "", lojaId: "l1", meta: 15000, telefone: "", ativo: true, desde: new Date().toISOString().slice(0, 10) };
    abrirModal({ titulo: novo ? "Cadastrar atendente" : "Editar atendente", html: `<div class="campo"><label for="at-n">Nome completo</label><input id="at-n" value="${escapeHTML(a.nome)}"></div><div class="campos-2"><div class="campo"><label for="at-e">E-mail</label><input id="at-e" type="email" value="${escapeHTML(a.email)}"></div><div class="campo"><label for="at-t">Telefone</label><input id="at-t" value="${escapeHTML(a.telefone)}"></div></div><div class="campos-2"><div class="campo"><label for="at-l">Loja</label><select id="at-l">${getLojas(true).map(l => `<option value="${l.id}" ${l.id === a.lojaId ? "selected" : ""}>${escapeHTML(l.nome)}</option>`).join("")}</select></div><div class="campo"><label for="at-m">Meta mensal (R$)</label><input id="at-m" type="number" min="0" value="${a.meta}"></div></div>${novo ? `<p class="nota-demo">Senha inicial de demonstração: 123456.</p>` : ""}`,
      acoes: [{ texto: "Cancelar" }, { texto: "Salvar", classe: "btn-primario", acao: f => { const n = document.getElementById("at-n").value.trim(), e = document.getElementById("at-e").value.trim(); if (n.split(" ").length < 2) return toast("Informe nome e sobrenome.", "erro"); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return toast("E-mail inválido.", "erro"); if (getAtendentes().some(x => x.email === e && x.id !== a.id)) return toast("E-mail já cadastrado.", "erro"); Object.assign(a, { nome: n, email: e, telefone: document.getElementById("at-t").value, lojaId: document.getElementById("at-l").value, meta: +document.getElementById("at-m").value }); if (!a.cpf) a.cpf = gerarCPF(String(Date.now()).slice(-9)); salvarAtendente(a); f(); toast("Atendente salva."); desenhar(); } }] });
  };
  adm().addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.id === "nova-at") form(null);
    if (b.dataset.ed) form(getAtendentePorId(b.dataset.ed));
    if (b.dataset.ver) { const a = getAtendentePorId(b.dataset.ver); const at = getAtendimentos({ atendenteId: a.id }); abrirModal({ titulo: a.nome, html: `<dl class="ficha"><div><dt>Loja</dt><dd>${escapeHTML(getLojaPorId(a.lojaId).nome)}</dd></div><div><dt>Desde</dt><dd>${dataBR(a.desde)}</dd></div><div><dt>CPF</dt><dd>${mascararCPF(a.cpf)}</dd></div><div><dt>Atendimentos</dt><dd>${at.length} (${at.filter(x => x.status === "concluido").length} convertidos)</dd></div><div><dt>Acessos a fichas</dt><dd>${getAuditoria().filter(x => x.usuario === a.nome).length} registros na auditoria</dd></div></dl>` }); }
    if (b.dataset.tog) { const a = getAtendentePorId(b.dataset.tog); if (a.ativo && !(await confirmar("Desativar acesso", `${escapeHTML(a.nome)} não poderá mais entrar no sistema.`, "Desativar", true))) return; a.ativo = !a.ativo; salvarAtendente(a); toast(a.ativo ? "Acesso ativado." : "Acesso desativado.", "info"); desenhar(); }
  });
  desenhar();
}

/* =========================================================================
   UNIDADES
   ========================================================================= */
function paginaUnidades() {
  const desenhar = () => {
    adm().innerHTML = `<div class="linha-flex espaco-entre mb-1"><p class="texto-suave mb-0">Endereços, telefones e horários: AINDA EM DEFINIÇÃO.</p><button class="btn btn-primario btn-sm" id="nova-un"><i data-lucide="plus"></i> Cadastrar unidade</button></div>
      <div class="grade-3">${getLojas().map(l => `<article class="card unidade"><div class="card__topo"><span class="badge badge--rose">${escapeHTML(l.tipo)}</span>${badgeAtivo(l.ativo)}</div><h2 class="h3">${escapeHTML(l.nome)}</h2><p><i data-lucide="map-pin"></i> ${escapeHTML(l.endereco)} — ${escapeHTML(l.cidade)}</p><p><i data-lucide="phone"></i> ${escapeHTML(l.telefone)}</p><p><i data-lucide="clock"></i> ${escapeHTML(l.horario)}</p><p class="texto-suave">${getAtendentes().filter(a => a.lojaId === l.id && a.ativo).length} atendentes • ${getProdutos().reduce((t, p) => t + estoqueTotal(p, l.id), 0)} un. em estoque</p><div class="linha-flex"><button class="btn btn-contorno btn-sm" data-ed="${l.id}"><i data-lucide="pencil"></i> Editar</button><button class="btn btn-claro btn-sm" data-tog="${l.id}">${l.ativo ? "Desativar" : "Ativar"}</button></div></article>`).join("")}</div>`;
    icones();
  };
  const form = l => {
    const novo = !l; l = l || { id: uid("l"), nome: "", tipo: "Loja", endereco: "", cidade: "", cep: "", telefone: "", horario: "", ativo: true };
    abrirModal({ titulo: novo ? "Cadastrar unidade" : "Editar unidade", html: `<div class="campos-2"><div class="campo"><label for="u-n">Nome</label><input id="u-n" value="${escapeHTML(l.nome)}"></div><div class="campo"><label for="u-t">Tipo</label><select id="u-t">${["Loja", "Quiosque", "Centro de distribuição"].map(t => `<option ${t === l.tipo ? "selected" : ""}>${t}</option>`).join("")}</select></div></div><div class="campo"><label for="u-e">Endereço</label><input id="u-e" value="${escapeHTML(l.endereco)}"></div><div class="campos-3"><div class="campo"><label for="u-c">Cidade/UF</label><input id="u-c" value="${escapeHTML(l.cidade)}"></div><div class="campo"><label for="u-cep">CEP</label><input id="u-cep" value="${escapeHTML(l.cep)}"></div><div class="campo"><label for="u-tel">Telefone</label><input id="u-tel" value="${escapeHTML(l.telefone)}"></div></div><div class="campo"><label for="u-h">Horário de funcionamento</label><input id="u-h" value="${escapeHTML(l.horario)}"></div>`,
      acoes: [{ texto: "Cancelar" }, { texto: "Salvar", classe: "btn-primario", acao: f => { const n = document.getElementById("u-n").value.trim(); if (!n || !document.getElementById("u-e").value.trim()) return toast("Informe nome e endereço.", "erro"); Object.assign(l, { nome: n, tipo: document.getElementById("u-t").value, endereco: document.getElementById("u-e").value, cidade: document.getElementById("u-c").value, cep: document.getElementById("u-cep").value, telefone: document.getElementById("u-tel").value, horario: document.getElementById("u-h").value }); salvarLoja(l); if (novo) getProdutos(true).forEach(p => { p.variacoes.forEach(v => (v.estoque[l.id] = 0)); salvarProduto(p); }); f(); toast("Unidade salva."); desenhar(); } }] });
  };
  adm().addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.id === "nova-un") form(null);
    if (b.dataset.ed) form(getLojaPorId(b.dataset.ed));
    if (b.dataset.tog) { const l = getLojaPorId(b.dataset.tog); l.ativo = !l.ativo; salvarLoja(l); toast(l.ativo ? "Unidade ativada." : "Unidade desativada.", "info"); desenhar(); }
  });
  desenhar();
}

/* =========================================================================
   CUPONS, PROMOÇÕES E BANNERS
   ========================================================================= */
function paginaCupons() {
  const tab = param("tab") === "banners" ? "banners" : "cupons";
  definirTituloPainel(tab === "banners" ? "Banners da home" : "Cupons e promoções");
  adm().innerHTML = `<nav class="abas"><a class="aba${tab === "cupons" ? " ativa" : ""}" href="cupons.html">Cupons</a><a class="aba${tab === "banners" ? " ativa" : ""}" href="cupons.html?tab=banners">Banners do carrossel</a></nav><div id="cp-corpo"></div>`;
  tab === "cupons" ? abaCupons() : abaBanners();
}
function abaCupons() {
  const corpo = document.getElementById("cp-corpo");
  const desenhar = () => {
    corpo.innerHTML = `<section class="card"><div class="card__topo"><p class="mb-0"><strong>${getCupons().length}</strong> cupons</p><button class="btn btn-primario btn-sm" id="novo-cp"><i data-lucide="plus"></i> Novo cupom</button></div>
      <div class="tabela-wrap"><table class="tabela"><thead><tr><th>Código</th><th>Tipo</th><th>Valor</th><th>Mínimo</th><th>Validade</th><th>Usos</th><th>Situação</th><th><span class="sr-only">Ações</span></th></tr></thead><tbody>${getCupons().map(c => { const v = validarCupom(c.codigo, 999999); return `<tr><td><strong>${c.codigo}</strong><br><small class="texto-suave">${escapeHTML(c.descricao)}</small></td><td>${{ percentual: "Percentual", valor: "Valor fixo", frete: "Frete grátis" }[c.tipo]}</td><td>${c.tipo === "percentual" ? c.valor + "%" : c.tipo === "valor" ? moeda(c.valor) : "—"}</td><td>${c.minimo ? moeda(c.minimo) : "—"}</td><td>${dataBR(c.validade)}</td><td>${c.usos}/${c.limite}<div class="progresso"><span style="width:${Math.min(100, (c.usos / c.limite) * 100)}%"></span></div></td><td>${v.ok ? '<span class="badge badge--ok">Válido</span>' : `<span class="badge badge--erro">${escapeHTML(v.mensagem.replace("Este cupom ", "").replace(".", ""))}</span>`}</td><td><div class="acoes"><button class="btn-icone" data-ed="${c.codigo}" aria-label="Editar"><i data-lucide="pencil"></i></button><button class="btn btn-sm btn-claro" data-tog="${c.codigo}">${c.ativo ? "Desativar" : "Ativar"}</button><button class="btn-icone" data-del="${c.codigo}" aria-label="Excluir"><i data-lucide="trash-2"></i></button></div></td></tr>`; }).join("")}</tbody></table></div><p class="nota-demo">Ofertas e condições comerciais reais: AINDA EM DEFINIÇÃO.</p></section>`;
    icones(); tabelasResponsivas();
  };
  const form = c => {
    const novo = !c; c = c || { codigo: "", tipo: "percentual", valor: 10, minimo: 0, validade: dt(-30).slice(0, 10), limite: 100, usos: 0, ativo: true, descricao: "" };
    abrirModal({ titulo: novo ? "Novo cupom" : "Editar cupom", html: `<div class="campos-2"><div class="campo"><label for="cp-cod">Código</label><input id="cp-cod" value="${c.codigo}" ${novo ? "" : "readonly"} style="text-transform:uppercase"></div><div class="campo"><label for="cp-tipo">Tipo</label><select id="cp-tipo">${[["percentual", "Percentual (%)"], ["valor", "Valor fixo (R$)"], ["frete", "Frete grátis"]].map(([v, t]) => `<option value="${v}" ${c.tipo === v ? "selected" : ""}>${t}</option>`).join("")}</select></div></div><div class="campos-3"><div class="campo"><label for="cp-val">Valor</label><input id="cp-val" type="number" min="0" value="${c.valor}"></div><div class="campo"><label for="cp-min">Valor mínimo (R$)</label><input id="cp-min" type="number" min="0" value="${c.minimo}"></div><div class="campo"><label for="cp-lim">Limite de uso</label><input id="cp-lim" type="number" min="1" value="${c.limite}"></div></div><div class="campos-2"><div class="campo"><label for="cp-vld">Validade</label><input id="cp-vld" type="date" value="${c.validade}"></div><div class="campo"><label for="cp-desc">Descrição</label><input id="cp-desc" value="${escapeHTML(c.descricao)}"></div></div>`,
      acoes: [{ texto: "Cancelar" }, { texto: "Salvar", classe: "btn-primario", acao: f => { const cod = document.getElementById("cp-cod").value.trim().toUpperCase().replace(/\s/g, ""); if (cod.length < 4) return toast("Código com pelo menos 4 caracteres.", "erro"); if (novo && getCupons().some(x => x.codigo === cod)) return toast("Código já existe.", "erro"); const tipo = document.getElementById("cp-tipo").value, val = +document.getElementById("cp-val").value; if (tipo === "percentual" && (val <= 0 || val > 90)) return toast("Percentual entre 1 e 90.", "erro"); Object.assign(c, { codigo: cod, tipo, valor: val, minimo: +document.getElementById("cp-min").value, limite: +document.getElementById("cp-lim").value, validade: document.getElementById("cp-vld").value, descricao: document.getElementById("cp-desc").value || cod }); salvarCupom(c); f(); toast("Cupom salvo."); desenhar(); } }] });
  };
  corpo.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.id === "novo-cp") form(null);
    if (b.dataset.ed) form(getCupons().find(c => c.codigo === b.dataset.ed));
    if (b.dataset.tog) { const c = getCupons().find(x => x.codigo === b.dataset.tog); c.ativo = !c.ativo; salvarCupom(c); toast(c.ativo ? "Cupom ativado." : "Cupom desativado.", "info"); desenhar(); }
    if (b.dataset.del && await confirmar("Excluir cupom", `Excluir o cupom ${b.dataset.del}?`, "Excluir", true)) { excluirCupom(b.dataset.del); toast("Cupom excluído.", "info"); desenhar(); }
  });
  desenhar();
}
function abaBanners() {
  const corpo = document.getElementById("cp-corpo");
  const desenhar = () => {
    const l = getBanners(false);
    corpo.innerHTML = `<div class="linha-flex espaco-entre mb-1"><p class="texto-suave mb-0">Os slides aparecem no carrossel da página inicial, na ordem abaixo. Imagens oficiais: AINDA EM DEFINIÇÃO.</p><div class="linha-flex"><a class="btn btn-contorno btn-sm" href="${url("index.html")}" target="_blank"><i data-lucide="external-link"></i> Ver home</a><button class="btn btn-primario btn-sm" id="novo-bn"><i data-lucide="plus"></i> Novo slide</button></div></div>
      <ol class="banners-lista">${l.map((b, i) => `<li class="card banner-item${b.ativo ? "" : " inativo"}"><div class="banner-item__prev banner-item__prev--${b.estilo}">${(b.produtos || []).slice(0, 3).map(id => getProdutoPorId(id)).filter(Boolean).map(p => `<img src="${imagemProduto(p, { transparente: true })}" alt="">`).join("")}</div><div class="banner-item__info"><small class="texto-suave">Slide ${i + 1} • ${b.estilo === "vinho" ? "Fundo vinho" : "Foto clara"}</small><strong>${escapeHTML(b.titulo.replace(/\n/g, " "))}</strong><span class="texto-suave">${escapeHTML(b.botao)} → ${escapeHTML(b.link)}</span></div><div class="acoes"><button class="btn-icone" data-sobe="${i}" aria-label="Mover para cima" ${i === 0 ? "disabled" : ""}><i data-lucide="arrow-up"></i></button><button class="btn-icone" data-desce="${i}" aria-label="Mover para baixo" ${i === l.length - 1 ? "disabled" : ""}><i data-lucide="arrow-down"></i></button><button class="btn-icone" data-ed="${b.id}" aria-label="Editar"><i data-lucide="pencil"></i></button><button class="btn btn-sm btn-claro" data-tog="${b.id}">${b.ativo ? "Ocultar" : "Exibir"}</button><button class="btn-icone" data-del="${b.id}" aria-label="Excluir"><i data-lucide="trash-2"></i></button></div></li>`).join("")}</ol>`;
    icones();
  };
  const reordenar = (i, d) => { const l = getBanners(false); [l[i], l[i + d]] = [l[i + d], l[i]]; l.forEach((b, k) => (b.ordem = k + 1)); salvarBanners(l); desenhar(); };
  const form = b => {
    const novo = !b; b = b || { id: uid("b"), ordem: getBanners(false).length + 1, ativo: true, estilo: "vinho", pretitulo: "", titulo: "", texto: "", botao: "Ver produtos", link: "pages/catalogo.html", botao2: "", link2: "", produtos: [] };
    abrirModal({ titulo: novo ? "Novo slide" : "Editar slide", largura: "modal--largo", html: `<div class="campos-2"><div class="campo"><label for="bn-est">Estilo (imagem)</label><select id="bn-est"><option value="vinho">Fundo vinho com pedestais</option><option value="claro" ${b.estilo === "claro" ? "selected" : ""}>Foto ambientada clara</option></select></div><div class="campo"><label for="bn-pre">Texto pequeno</label><input id="bn-pre" value="${escapeHTML(b.pretitulo)}"></div></div><div class="campo"><label for="bn-tit">Título (use Enter para quebrar linha)</label><textarea id="bn-tit" rows="2">${escapeHTML(b.titulo)}</textarea></div><div class="campo"><label for="bn-txt">Texto</label><input id="bn-txt" value="${escapeHTML(b.texto)}"></div><div class="campos-2"><div class="campo"><label for="bn-b1">Botão principal</label><input id="bn-b1" value="${escapeHTML(b.botao)}"></div><div class="campo"><label for="bn-l1">Link</label><input id="bn-l1" value="${escapeHTML(b.link)}"></div></div><div class="campos-2"><div class="campo"><label for="bn-b2">Botão secundário</label><input id="bn-b2" value="${escapeHTML(b.botao2)}"></div><div class="campo"><label for="bn-l2">Link</label><input id="bn-l2" value="${escapeHTML(b.link2)}"></div></div><div class="campo"><label for="bn-prods">Produtos exibidos (imagem — até 4)</label><select id="bn-prods" multiple size="6">${getProdutos().map(p => `<option value="${p.id}" ${b.produtos.includes(p.id) ? "selected" : ""}>${escapeHTML(p.nome)}</option>`).join("")}</select></div>`,
      acoes: [{ texto: "Cancelar" }, { texto: "Salvar", classe: "btn-primario", acao: f => { const t = document.getElementById("bn-tit").value.trim(); if (!t) return toast("Informe o título.", "erro"); Object.assign(b, { estilo: document.getElementById("bn-est").value, pretitulo: document.getElementById("bn-pre").value, titulo: t, texto: document.getElementById("bn-txt").value, botao: document.getElementById("bn-b1").value || "Ver produtos", link: document.getElementById("bn-l1").value || "pages/catalogo.html", botao2: document.getElementById("bn-b2").value, link2: document.getElementById("bn-l2").value, produtos: [...document.getElementById("bn-prods").selectedOptions].map(o => o.value).slice(0, 4) }); const l = getBanners(false); const i = l.findIndex(x => x.id === b.id); if (i >= 0) l[i] = b; else l.push(b); salvarBanners(l); f(); toast("Slide salvo — já aparece na home."); desenhar(); } }] });
  };
  corpo.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.id === "novo-bn") form(null);
    if (b.dataset.sobe) reordenar(+b.dataset.sobe, -1);
    if (b.dataset.desce) reordenar(+b.dataset.desce, 1);
    if (b.dataset.ed) form(getBanners(false).find(x => x.id === b.dataset.ed));
    if (b.dataset.tog) { const l = getBanners(false); const x = l.find(y => y.id === b.dataset.tog); x.ativo = !x.ativo; salvarBanners(l); desenhar(); }
    if (b.dataset.del && await confirmar("Excluir slide", "Excluir este slide do carrossel?", "Excluir", true)) { salvarBanners(getBanners(false).filter(x => x.id !== b.dataset.del)); toast("Slide excluído.", "info"); desenhar(); }
  });
  desenhar();
}

/* =========================================================================
   RELATÓRIOS
   ========================================================================= */
function paginaRelatorios() {
  const peds = getPedidos(), prods = getProdutos(true);
  adm().innerHTML = `
    <div class="card linha-flex espaco-entre"><div class="linha-flex"><label for="r-per" class="rotulo-campo">Período</label><select id="r-per" class="input input--sm"><option value="30">Últimos 30 dias</option><option value="90">Últimos 90 dias</option><option value="365" selected>Últimos 12 meses</option></select></div><p class="texto-suave mb-0">Indicadores ilustrativos combinando os pedidos do protótipo com uma base fictícia.</p><button class="btn btn-contorno btn-sm" id="exportar"><i data-lucide="download"></i> Exportar CSV</button></div>
    <div class="grade-graficos grade-graficos--2">
      <section class="card"><h2 class="h3">Vendas por loja</h2><div class="grafico"><canvas id="r-loja" role="img" aria-label="Vendas por loja"></canvas></div></section>
      <section class="card"><h2 class="h3">Vendas por canal</h2><div class="grafico"><canvas id="r-canal" role="img" aria-label="Vendas por canal"></canvas></div></section>
      <section class="card"><h2 class="h3">Vendas por atendente</h2><div class="grafico"><canvas id="r-atend" role="img" aria-label="Vendas por atendente"></canvas></div></section>
      <section class="card"><h2 class="h3">Vendas por categoria</h2><div class="grafico"><canvas id="r-cat" role="img" aria-label="Vendas por categoria"></canvas></div></section>
      <section class="card"><h2 class="h3">Vendas por marca</h2><div class="grafico"><canvas id="r-marca" role="img" aria-label="Vendas por marca"></canvas></div></section>
      <section class="card"><h2 class="h3">Funil de vendas</h2><div class="grafico"><canvas id="r-funil" role="img" aria-label="Funil de vendas"></canvas></div></section>
    </div>
    <section class="card"><h2 class="h3">Volume de vendas por período <small class="texto-suave">— picos em Dia das Mães, Dia dos Namorados, Black Friday e Natal</small></h2><div class="grafico grafico--alto"><canvas id="r-periodo" role="img" aria-label="Vendas por mês"></canvas></div></section>
    <div class="grade-graficos grade-graficos--2">
      <section class="card"><h2 class="h3">Carrinhos abandonados x recuperados</h2><div class="grafico"><canvas id="r-carr" role="img" aria-label="Carrinhos abandonados e recuperados"></canvas></div></section>
      <section class="card"><h2 class="h3">Uso de cupons</h2><div class="grafico"><canvas id="r-cup" role="img" aria-label="Uso de cupons"></canvas></div></section>
    </div>
    <div class="grade-3">
      ${[["Mais vistos", "vistos", "eye"], ["Mais favoritados", "favoritados", "heart"], ["Mais vendidos", "vendidos", "trophy"]].map(([t, k, ic]) => `<section class="card"><h2 class="h3"><i data-lucide="${ic}"></i> ${t}</h2><ol class="ranking-rel">${prods.slice().sort((a, b) => b[k] - a[k]).slice(0, 5).map(p => `<li><span>${escapeHTML(p.nome)}</span><strong>${p[k].toLocaleString("pt-BR")}</strong></li>`).join("")}</ol></section>`).join("")}
    </div>
    <section class="card"><h2 class="h3"><i data-lucide="refresh-cw"></i> Giro de estoque e produtos parados</h2>
      <div class="tabela-wrap"><table class="tabela"><thead><tr><th>Produto</th><th>Estoque</th><th>Vendidos (12m)</th><th>Giro</th><th>Situação</th></tr></thead><tbody>${prods.map(p => ({ p, est: estoqueTotal(p), giro: p.vendidos / Math.max(1, estoqueTotal(p)) })).sort((a, b) => a.giro - b.giro).slice(0, 8).map(x => `<tr><td>${escapeHTML(x.p.nome)}</td><td>${x.est}</td><td>${x.p.vendidos}</td><td>${x.giro.toFixed(1)}x</td><td>${x.est === 0 ? '<span class="badge badge--erro">Ruptura</span>' : x.giro < 4 ? '<span class="badge badge--aviso">Parado</span>' : '<span class="badge badge--ok">Saudável</span>'}</td></tr>`).join("")}</tbody></table></div></section>`;
  const fator = () => +document.getElementById("r-per").value / 365;
  let charts = [];
  const desenhar = () => {
    charts.forEach(c => c && c.destroy()); charts = [];
    const f = fator();
    const lojas = getLojas(true);
    charts.push(grafico("r-loja", { type: "bar", data: { labels: [...lojas.map(l => l.nome), "Site (CD)"], datasets: [{ label: "Faturamento (R$)", data: [...lojas.map(l => Math.round((peds.filter(p => p.lojaId === l.id).reduce((t, p) => t + p.total, 0) + fakeNum(l.id, 90000, 180000)) * f)), Math.round((peds.filter(p => p.lojaId === "cd").reduce((t, p) => t + p.total, 0) + 210000) * f)], backgroundColor: [COR.vinho, COR.ameixa2, COR.rose, COR.dourado], borderRadius: 8 }] }, options: { plugins: { legend: { display: false } } } }));
    const canais = ["site", "loja", "whatsapp", "instagram"];
    charts.push(grafico("r-canal", { type: "doughnut", data: { labels: canais.map(c => ROTULO_CANAL[c]), datasets: [{ data: canais.map(c => Math.round((peds.filter(p => p.canal === c).reduce((t, p) => t + p.total, 0) + fakeNum(c, 30000, 200000)) * f)), backgroundColor: [COR.vinho, COR.rose, COR.dourado, COR.ameixa2], borderColor: "#fff", borderWidth: 2 }] }, options: { cutout: "60%" } }));
    const ats = getAtendentes();
    charts.push(grafico("r-atend", { type: "bar", data: { labels: ats.map(a => a.nome.split(" ")[0]), datasets: [{ label: "Vendas", data: ats.map(a => Math.round((getPedidos({ atendenteId: a.id }).reduce((t, p) => t + p.total, 0) + fakeNum(a.id, 40000, 120000)) * f)), backgroundColor: COR.ameixa2, borderRadius: 6 }, { label: "Meta", data: ats.map(a => Math.round(a.meta * 12 * f)), backgroundColor: COR.rose2, borderRadius: 6 }] }, options: { indexAxis: "y" } }));
    const cats = getCategorias();
    charts.push(grafico("r-cat", { type: "bar", data: { labels: cats.map(c => c.nome), datasets: [{ label: "Unidades", data: cats.map(c => Math.round(prods.filter(p => p.categoria === c.id).reduce((t, p) => t + p.vendidos, 0) * f)), backgroundColor: PALETA, borderRadius: 6 }] }, options: { plugins: { legend: { display: false } } } }));
    const ms = getMarcas();
    charts.push(grafico("r-marca", { type: "pie", data: { labels: ms.map(m => m.nome), datasets: [{ data: ms.map(m => Math.round(prods.filter(p => p.marca === m.id).reduce((t, p) => t + p.vendidos * precoBase(p).preco, 0) * f)), backgroundColor: PALETA, borderColor: "#fff", borderWidth: 2 }] } }));
    charts.push(grafico("r-funil", { type: "bar", data: { labels: ["Visitas", "Favorito/sacola", "Checkout", "Compra"], datasets: [{ label: "Sessões", data: [48200, 9640, 3120, 1830].map(v => Math.round(v * f)), backgroundColor: [COR.nude, COR.rose, COR.ameixa2, COR.vinho], borderRadius: 6 }] }, options: { indexAxis: "y", plugins: { legend: { display: false } } } }));
    const meses = Array.from({ length: 12 }, (_, i) => { const d = new Date(); d.setMonth(d.getMonth() - 11 + i); return d; });
    const pico = m => ({ 4: 1.55, 5: 1.35, 10: 1.4, 11: 1.9 }[m] || 1);
    charts.push(grafico("r-periodo", { type: "bar", data: { labels: meses.map(d => d.toLocaleDateString("pt-BR", { month: "short", year: "2-digit" })), datasets: [{ type: "line", label: "Pedidos", data: meses.map((d, i) => Math.round((180 + fakeNum("p" + i, 0, 60)) * pico(d.getMonth()))), borderColor: COR.dourado, backgroundColor: COR.dourado, yAxisID: "y1", tension: .3 }, { label: "Faturamento (R$)", data: meses.map((d, i) => Math.round((40000 + fakeNum("f" + i, 0, 9000)) * pico(d.getMonth()))), backgroundColor: meses.map(d => pico(d.getMonth()) > 1 ? COR.vinho : COR.rose), borderRadius: 6 }] }, options: { scales: { y: { position: "left" }, y1: { position: "right", grid: { drawOnChartArea: false } } } } }));
    charts.push(grafico("r-carr", { type: "bar", data: { labels: ["Sem 1", "Sem 2", "Sem 3", "Sem 4"], datasets: [{ label: "Abandonados", data: [62, 71, 58, 66].map(v => Math.round(v * Math.max(f, .25) * 4)), backgroundColor: COR.rose, borderRadius: 6 }, { label: "Recuperados", data: [18, 24, 21, 27].map(v => Math.round(v * Math.max(f, .25) * 4)), backgroundColor: COR.vinho, borderRadius: 6 }] } }));
    const cps = getCupons();
    charts.push(grafico("r-cup", { type: "bar", data: { labels: cps.map(c => c.codigo), datasets: [{ label: "Usos", data: cps.map(c => c.usos), backgroundColor: cps.map(c => (c.ativo ? COR.ameixa2 : COR.cinza)), borderRadius: 6 }] }, options: { plugins: { legend: { display: false } } } }));
  };
  document.getElementById("r-per").addEventListener("change", desenhar);
  document.getElementById("exportar").addEventListener("click", () => {
    const linhas = [["pedido", "data", "canal", "loja", "total", "status"], ...peds.map(p => [p.numero, dataBR(p.data), p.canal, (getLojaPorId(p.lojaId) || {}).nome, p.total.toFixed(2).replace(".", ","), p.status])];
    const blob = new Blob(["﻿" + linhas.map(l => l.join(";")).join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "relatorio-pedidos-demo.csv"; a.click(); URL.revokeObjectURL(a.href);
    toast("Relatório exportado (dados fictícios).");
  });
  desenhar();
}

/* =========================================================================
   JORNADA DE COMPRA INTEGRADA — diagrama animado + demonstração passo a passo
   ========================================================================= */
const NOS_JORNADA = [
  { id: "instagram", nome: "Instagram", icone: "instagram", col: 1, lin: 1 },
  { id: "site", nome: "Site", icone: "monitor", col: 2, lin: 1 },
  { id: "whatsapp", nome: "WhatsApp / atendimento", icone: "message-circle", col: 3, lin: 1 },
  { id: "amostras", nome: "Amostras e consultoria", icone: "sparkles", col: 1, lin: 2 },
  { id: "dados", nome: "Perfil único da cliente", icone: "fingerprint", col: 2, lin: 2, central: true },
  { id: "loja", nome: "Lojas físicas", icone: "store", col: 3, lin: 2 },
  { id: "checkout", nome: "Checkout e pagamento (simulado)", icone: "credit-card", col: 1, lin: 3 },
  { id: "entrega", nome: "Entrega / retirada", icone: "truck", col: 2, lin: 3 },
  { id: "posvenda", nome: "Pós-venda e reposição", icone: "refresh-ccw", col: 3, lin: 3 }
];
const LIGACOES_JORNADA = [["instagram", "site"], ["site", "whatsapp"], ["site", "dados"], ["instagram", "dados"], ["whatsapp", "dados"], ["amostras", "dados"], ["loja", "dados"], ["checkout", "dados"], ["entrega", "dados"], ["posvenda", "dados"], ["amostras", "loja"], ["checkout", "entrega"], ["entrega", "posvenda"], ["whatsapp", "loja"]];
const PASSOS_JORNADA = [
  { nos: ["instagram", "site"], titulo: "1. Descoberta no Instagram", texto: "A cliente vê um body splash em um post e acessa o site pelo link.", dado: "Origem da visita registrada: campanha de Instagram." },
  { nos: ["site", "dados"], titulo: "2. Quiz, favoritos e sacola", texto: "Ela faz o quiz (resultado: gourmand), favorita uma fragrância e deixa itens na sacola.", dado: "Perfil olfativo, favoritos e sacola salvos no perfil único." },
  { nos: ["dados"], titulo: "3. Interesse e carrinho abandonado", texto: "O sistema registra o interesse e marca a sacola como abandonada após 1 hora.", dado: "Alerta “carrinho abandonado” enviado à loja de origem." },
  { nos: ["amostras", "loja"], titulo: "4. Amostras ou consultoria", texto: "A cliente solicita amostras e agenda uma consultoria na Loja Centro.", dado: "Agendamento aparece na agenda da consultora." },
  { nos: ["loja", "dados"], titulo: "5. A atendente vê todo o histórico", texto: "Na loja, a consultora busca pelo CPF e vê favoritos, sacola, quiz e compras — sem começar do zero.", dado: "Acesso à ficha registrado na auditoria (LGPD)." },
  { nos: ["loja", "whatsapp"], titulo: "6. Atendimento e envio da sacola", texto: "A atendente registra o atendimento e envia a sacola pelo WhatsApp (simulado).", dado: "Status do atendimento: “Sacola enviada”." },
  { nos: ["site", "checkout"], titulo: "7. Compra pela própria conta", texto: "A cliente finaliza a compra na conta dela, com cupom e pontos.", dado: "Pedido criado e pontos de fidelidade creditados." },
  { nos: ["checkout", "entrega"], titulo: "8. Entrega ou retirada", texto: "O pedido avança: pagamento aprovado → separação → enviado ou pronto para retirada.", dado: "Cada etapa com data, horário e responsável." },
  { nos: ["entrega", "posvenda"], titulo: "9. Acompanhamento e reposição", texto: "A cliente acompanha tudo na área dela e, semanas depois, recebe o lembrete “Hora de repor”.", dado: "Notificação de reposição + nova jornada começa." }
];
function paginaJornada(s) {
  const eventos = getEventos();
  const porCanal = Object.keys(ROTULO_CANAL).map(c => [c, eventos.filter(e => e.canal === c).length]);
  adm().innerHTML = `
    <section class="card jornada-intro"><p class="pretitulo">Principal proposta de valor</p><h2>Uma jornada, todos os canais</h2><p>As informações da cliente a acompanham entre site, Instagram, WhatsApp e lojas físicas. Qualquer consultora continua o atendimento de onde parou.</p><p class="nota-demo">Integrações com pagamento, transportadoras, Instagram e WhatsApp são apenas simuladas no protótipo.</p></section>
    <section class="card">
      <div class="diagrama" id="diagrama">
        <svg class="diagrama__linhas" id="diagrama-svg" aria-hidden="true"></svg>
        ${NOS_JORNADA.map(n => `<div class="no${n.central ? " no--central" : ""}" id="no-${n.id}" style="grid-column:${n.col};grid-row:${n.lin}"><span class="no__icone"><i data-lucide="${n.icone}"></i></span><strong>${n.nome}</strong></div>`).join("")}
      </div>
      <div class="passo-jornada" aria-live="polite" id="passo-jornada"></div>
      <div class="linha-flex" style="justify-content:center"><button class="btn btn-claro" id="pj-ant"><i data-lucide="arrow-left"></i> Anterior</button><button class="btn btn-contorno" id="pj-auto"><i data-lucide="play"></i> Reproduzir</button><button class="btn btn-primario" id="pj-prox">Próximo passo <i data-lucide="arrow-right"></i></button></div>
    </section>
    <div class="grade-painel">
      <section class="card"><h2 class="h3"><i data-lucide="bar-chart-3"></i> Registros por canal</h2><div class="grafico"><canvas id="j-canais" role="img" aria-label="Registros de jornada por canal"></canvas></div></section>
      <section class="card"><h2 class="h3"><i data-lucide="route"></i> Linha do tempo integrada (todas as clientes)</h2><ol class="jornada-lista jornada-lista--compacta">${eventos.slice(0, 8).map(ev => `<li><a class="jornada-evento" href="ficha-cliente.html?id=${ev.clienteId}"><span class="jornada-evento__icone jornada-evento__icone--${ev.canal}"><i data-lucide="${ICONE_CANAL[ev.canal]}"></i></span><span class="jornada-evento__txt"><small>${dataHoraBR(ev.data)} — <strong>${ROTULO_CANAL[ev.canal]}</strong> • ${escapeHTML((getClientePorId(ev.clienteId) || {}).nome || "")}</small>${escapeHTML(ev.descricao)}</span></a></li>`).join("")}</ol></section>
    </div>`;
  icones();
  grafico("j-canais", { type: "bar", data: { labels: porCanal.map(([c]) => ROTULO_CANAL[c]), datasets: [{ data: porCanal.map(([, n]) => n), backgroundColor: [COR.vinho, COR.rose, COR.dourado, COR.ameixa2, COR.nude], borderRadius: 8 }] }, options: { plugins: { legend: { display: false } }, scales: { y: { ticks: { stepSize: 1 } } } } });
  const svg = document.getElementById("diagrama-svg"), diag = document.getElementById("diagrama");
  const linhas = () => {
    const r0 = diag.getBoundingClientRect();
    svg.setAttribute("viewBox", `0 0 ${r0.width} ${r0.height}`);
    svg.innerHTML = LIGACOES_JORNADA.map(([a, b]) => {
      const ra = document.getElementById("no-" + a).getBoundingClientRect(), rb = document.getElementById("no-" + b).getBoundingClientRect();
      return `<line data-l="${a}-${b}" x1="${ra.left + ra.width / 2 - r0.left}" y1="${ra.top + ra.height / 2 - r0.top}" x2="${rb.left + rb.width / 2 - r0.left}" y2="${rb.top + rb.height / 2 - r0.top}"/>`;
    }).join("");
    destacar();
  };
  let passo = 0, timer = null;
  function destacar() {
    const p = PASSOS_JORNADA[passo];
    document.querySelectorAll(".no").forEach(n => n.classList.toggle("ativo", p.nos.includes(n.id.replace("no-", ""))));
    svg.querySelectorAll("line").forEach(l => { const [a, b] = l.dataset.l.split("-"); l.classList.toggle("ativa", p.nos.includes(a) && p.nos.includes(b) || (p.nos.length === 1 && (a === p.nos[0] || b === p.nos[0]))); });
    document.getElementById("passo-jornada").innerHTML = `<div class="passo-jornada__barra">${PASSOS_JORNADA.map((_, i) => `<span class="${i <= passo ? "on" : ""}"></span>`).join("")}</div><h3>${p.titulo}</h3><p>${p.texto}</p><p class="passo-jornada__dado"><i data-lucide="database"></i> ${p.dado}</p>`;
    document.getElementById("pj-ant").disabled = passo === 0;
    document.getElementById("pj-prox").innerHTML = passo === PASSOS_JORNADA.length - 1 ? `Recomeçar <i data-lucide="rotate-ccw"></i>` : `Próximo passo <i data-lucide="arrow-right"></i>`;
    icones();
  }
  const ir = n => { passo = (n + PASSOS_JORNADA.length) % PASSOS_JORNADA.length; destacar(); };
  document.getElementById("pj-ant").addEventListener("click", () => ir(passo - 1));
  document.getElementById("pj-prox").addEventListener("click", () => ir(passo + 1));
  document.getElementById("pj-auto").addEventListener("click", e => {
    const b = e.currentTarget;
    if (timer) { clearInterval(timer); timer = null; b.innerHTML = `<i data-lucide="play"></i> Reproduzir`; icones(); return; }
    timer = setInterval(() => ir(passo + 1), 3200); b.innerHTML = `<i data-lucide="pause"></i> Pausar`; icones();
  });
  window.addEventListener("resize", linhas);
  setTimeout(linhas, 50);
}

/* =========================================================================
   SEGURANÇA, AUDITORIA E LGPD
   ========================================================================= */
const PERMISSOES_PADRAO = {
  "Ver vitrine e comprar": [1, 1, 1], "Ver a própria conta": [1, 0, 0], "Buscar clientes da própria loja": [0, 1, 1], "Buscar clientes de todas as lojas": [0, 0, 1],
  "Ver observações sensíveis": [0, 1, 1], "Registrar vendas e atendimentos": [0, 1, 1], "Consultar estoque": [0, 1, 1], "Editar produtos e preços": [0, 0, 1],
  "Gerenciar cupons e banners": [0, 0, 1], "Gerenciar atendentes e lojas": [0, 0, 1], "Ver relatórios": [0, 0, 1], "Ver auditoria": [0, 0, 1]
};
function paginaSeguranca(s) {
  const tab = param("tab") || "auditoria";
  definirTituloPainel({ auditoria: "Auditoria", permissoes: "Segurança e permissões", lgpd: "Privacidade e LGPD" }[tab]);
  adm().innerHTML = `<nav class="abas"><a class="aba${tab === "auditoria" ? " ativa" : ""}" href="seguranca.html">Auditoria de acessos</a><a class="aba${tab === "permissoes" ? " ativa" : ""}" href="seguranca.html?tab=permissoes">Permissões por perfil</a><a class="aba${tab === "lgpd" ? " ativa" : ""}" href="seguranca.html?tab=lgpd">LGPD</a></nav><div id="sg-corpo"></div>`;
  const corpo = document.getElementById("sg-corpo");
  if (tab === "auditoria") {
    const desenhar = () => {
      const op = document.getElementById("au-op").value, us = document.getElementById("au-us").value;
      const l = getAuditoria().filter(a => (!op || a.operacao.startsWith(op)) && (!us || a.usuario === us));
      document.getElementById("tb-au").innerHTML = l.map(a => `<tr><td>${dataBR(a.data)} ${horaBR(a.data)}</td><td><strong>${escapeHTML(a.usuario)}</strong><br><small class="texto-suave">${escapeHTML(a.perfil)}</small></td><td>${escapeHTML((getClientePorId(a.clienteId) || {}).nome || a.clienteId || "—")}</td><td>${escapeHTML(a.lojaId === "—" ? "—" : (getLojaPorId(a.lojaId) || {}).nome || a.lojaId)}</td><td><span class="badge badge--${a.operacao.startsWith("exclus") ? "erro" : a.operacao.startsWith("visual") ? "info" : a.operacao.startsWith("venda") ? "ok" : "aviso"}">${escapeHTML(a.operacao)}</span></td></tr>`).join("") || `<tr><td colspan="5">Nenhum registro.</td></tr>`;
      tabelasResponsivas();
    };
    const usuarios = [...new Set(getAuditoria().map(a => a.usuario))];
    corpo.innerHTML = `<section class="card"><div class="card__topo"><div class="linha-flex"><label class="sr-only" for="au-op">Operação</label><select id="au-op" class="input input--sm"><option value="">Todas as operações</option>${["visualização", "edição", "venda", "envio de sacola", "exclusão"].map(o => `<option value="${o}">${o}</option>`).join("")}</select><label class="sr-only" for="au-us">Usuário</label><select id="au-us" class="input input--sm"><option value="">Todos os usuários</option>${usuarios.map(u => `<option>${escapeHTML(u)}</option>`).join("")}</select></div><span class="texto-suave">${getAuditoria().length} registros • o registro de auditoria não pode ser desativado</span></div>
      <div class="tabela-wrap"><table class="tabela"><thead><tr><th>Data e hora</th><th>Usuário</th><th>Cliente consultada</th><th>Loja de origem</th><th>Operação</th></tr></thead><tbody id="tb-au"></tbody></table></div></section>`;
    corpo.addEventListener("change", desenhar); desenhar();
  }
  if (tab === "permissoes") {
    const perms = DB.get("permissoes", PERMISSOES_PADRAO);
    corpo.innerHTML = `<section class="card"><p class="texto-suave">Controle de acesso por perfil (demonstrativo). Regra principal: atendentes só acessam fichas de clientes vinculadas à própria loja.</p>
      <div class="tabela-wrap"><table class="tabela tabela--permissoes"><thead><tr><th>Permissão</th><th>Cliente</th><th>Atendente</th><th>Administrador</th></tr></thead><tbody>${Object.entries(perms).map(([k, v]) => `<tr><td>${escapeHTML(k)}</td>${v.map((on, i) => `<td><label class="interruptor"><input type="checkbox" data-perm="${escapeHTML(k)}" data-i="${i}" ${on ? "checked" : ""} ${i === 2 || (i === 0 && k !== "Ver vitrine e comprar" && k !== "Ver a própria conta") ? "disabled" : ""}><span class="sr-only">${escapeHTML(k)} — ${["Cliente", "Atendente", "Administrador"][i]}</span><span class="interruptor__trilho" aria-hidden="true"></span></label></td>`).join("")}</tr>`).join("")}</tbody></table></div>
      <div class="linha-flex mt-1"><button class="btn btn-primario btn-sm" id="salvar-perm">Salvar permissões</button><button class="btn btn-claro btn-sm" id="reset-perm">Restaurar padrão</button></div><p class="nota-demo">As permissões do administrador são fixas. As alterações são ilustrativas.</p></section>
      <section class="card"><h2 class="h3"><i data-lucide="eye-off"></i> Mascaramento de dados</h2><p>Exemplo de como os dados aparecem para atendentes:</p><dl class="ficha ficha--2"><div><dt>CPF</dt><dd>${mascararCPF(getClientes()[0].cpf)}</dd></div><div><dt>Telefone</dt><dd>${mascararTelefone(getClientes()[0].telefone)}</dd></div><div><dt>E-mail</dt><dd>${mascararEmail(getClientes()[0].email)}</dd></div><div><dt>Pagamento</dt><dd>Nenhum dado de cartão é coletado ou armazenado</dd></div></dl></section>`;
    document.getElementById("salvar-perm").addEventListener("click", () => {
      const p = JSON.parse(JSON.stringify(perms));
      corpo.querySelectorAll("[data-perm]").forEach(i => (p[i.dataset.perm][+i.dataset.i] = i.checked ? 1 : 0));
      DB.set("permissoes", p); toast("Permissões salvas (demonstrativo).");
    });
    document.getElementById("reset-perm").addEventListener("click", () => { DB.remove("permissoes"); paginaSeguranca(s); icones(); tabelasResponsivas(); toast("Permissões padrão restauradas.", "info"); });
  }
  if (tab === "lgpd") {
    const solicit = getAuditoria().filter(a => a.operacao.startsWith("exclus"));
    const cl = getClientes();
    const ck = DB.get("cookies");
    corpo.innerHTML = `<div class="kpis"><div class="kpi"><i data-lucide="mail-check"></i><span><strong>${cl.filter(c => c.consentimentos.marketing).length}/${cl.length}</strong>Consentiram marketing</span></div><div class="kpi"><i data-lucide="cookie"></i><span><strong>${cl.filter(c => c.consentimentos.cookies).length}/${cl.length}</strong>Aceitaram cookies</span></div><div class="kpi"><i data-lucide="user-x"></i><span><strong>${solicit.length}</strong>Solicitações de exclusão</span></div><div class="kpi"><i data-lucide="shield-alert"></i><span><strong>${cl.filter(c => c.observacoes).length}</strong>Fichas com observações sensíveis</span></div></div>
      <section class="card"><h2 class="h3">Solicitações de exclusão de dados</h2><div class="tabela-wrap"><table class="tabela"><thead><tr><th>Data</th><th>Solicitante</th><th>Cliente</th><th>Status</th><th></th></tr></thead><tbody>${solicit.map(a => `<tr><td>${dataHoraBR(a.data)}</td><td>${escapeHTML(a.usuario)}</td><td>${escapeHTML((getClientePorId(a.clienteId) || {}).nome || a.clienteId)}</td><td><span class="badge badge--aviso">Em análise</span></td><td><button class="btn btn-contorno btn-sm" data-anon="${a.clienteId}">Anonimizar (demo)</button></td></tr>`).join("") || `<tr><td colspan="5">Nenhuma solicitação.</td></tr>`}</tbody></table></div></section>
      <section class="card"><h2 class="h3">Cookies deste navegador</h2><p>${ck ? `Essenciais: sim • Desempenho: ${ck.desempenho ? "sim" : "não"} • Marketing: ${ck.marketing ? "sim" : "não"} (em ${dataHoraBR(ck.data)})` : "Nenhuma escolha registrada."}</p><button class="btn btn-contorno btn-sm" id="reset-ck">Reexibir banner de cookies</button>
      <h3 class="mt-1">Boas práticas aplicadas no protótipo</h3><ul class="regras"><li><i data-lucide="check"></i> Pagamentos apenas simulados — sem número de cartão, validade ou CVV.</li><li><i data-lucide="check"></i> CPF, telefone e e-mail mascarados nas telas da equipe.</li><li><i data-lucide="check"></i> Toda abertura de ficha gera registro de auditoria.</li><li><i data-lucide="check"></i> Observações sensíveis exibidas com aviso e só para perfis autorizados.</li><li><i data-lucide="check"></i> Consentimentos de comunicação editáveis pela própria cliente.</li></ul></section>`;
    corpo.addEventListener("click", async e => {
      if (e.target.id === "reset-ck") { DB.remove("cookies"); toast("O banner aparecerá novamente.", "info"); setTimeout(() => location.reload(), 500); }
      const an = e.target.closest("[data-anon]");
      if (an && await confirmar("Anonimizar dados", "Os dados pessoais da cliente serão substituídos por valores anônimos (o histórico de pedidos é mantido para fins fiscais). Demonstrativo — use “Restaurar dados” para voltar.", "Anonimizar", true)) {
        const c = getClientePorId(an.dataset.anon); if (c) { Object.assign(c, { nome: "Cliente anonimizada", email: "anonimo-" + c.id + "@exemplo.com", telefone: "(00) 00000-0000", observacoes: "", favoritos: [], carrinho: [] }); salvarCliente(c); }
        registrarAuditoria("exclusão (anonimização concluída)", an.dataset.anon); toast("Dados anonimizados."); paginaSeguranca(s); icones(); tabelasResponsivas();
      }
    });
  }
}
