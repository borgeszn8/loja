/* =========================================================================
   cliente.js — Área da cliente
   Visão geral, favoritos, pedidos, amostras/consultorias, fidelidade e perfil.
   ========================================================================= */

document.addEventListener("DOMContentLoaded", () => {
  if (window.ACESSO_NEGADO) return;
  const c = clienteAtual(); if (!c) return;
  const pg = document.body.dataset.page;
  const acoes = { cliente: dashCliente, favoritos: paginaFavoritos, pedidos: paginaPedidos, "minhas-amostras": paginaMinhasAmostras, fidelidade: paginaFidelidade, "perfil-cliente": paginaPerfil };
  if (acoes[pg]) { acoes[pg](c); icones(); tabelasResponsivas(); }
});

const ROTULO_STATUS_AG = { agendada: ["Agendada", "info"], realizada: ["Realizada", "ok"], cancelada: ["Cancelada", "erro"], solicitada: ["Solicitada", "aviso"], enviada: ["Enviada", "ok"] };
function badgeStatusPedido(s) {
  const tipo = { entregue: "ok", cancelado: "erro", transito: "info", enviado: "info", "pronto-retirada": "aviso", separacao: "aviso", pago: "info", recebido: "" }[s];
  return `<span class="badge badge--${tipo}">${ROTULO_STATUS_PEDIDO[s]}</span>`;
}
const app = () => document.getElementById("conteudo");

/* ---------- Visão geral ---------- */
function dashCliente(c) {
  const pedidos = getPedidos({ clienteId: c.id });
  const andamento = pedidos.filter(p => !["entregue", "cancelado"].includes(p.status));
  const nivel = nivelFidelidade(c.pontosTotais);
  const proxAg = getAgenda({ clienteId: c.id }).filter(a => ["agendada", "solicitada", "enviada"].includes(a.status) && a.data >= new Date(Date.now() - 864e5 * 30).toISOString().slice(0, 10));
  const notifs = getNotificacoes(c.id);
  const cupons = getCupons().filter(x => x.ativo && validarCupom(x.codigo, 99999).ok).length;
  // "Hora de repor": produtos comprados há mais de 15 dias
  const repor = [];
  pedidos.filter(p => (Date.now() - new Date(p.data)) / 864e5 > 15 && p.status === "entregue").forEach(p => p.itens.forEach(i => { if (!repor.find(r => r.produtoId === i.produtoId)) repor.push(Object.assign({ data: p.data }, i)); }));
  const aniversario = c.nascimento && c.nascimento.slice(5, 7) === String(new Date().getMonth() + 1).padStart(2, "0");
  app().innerHTML = `
    <section class="boas-vindas">
      <span class="avatar avatar--lg">${iniciais(c.nome)}</span>
      <div><h2>Olá, ${escapeHTML(c.nome.split(" ")[0])}!</h2><p class="texto-suave">CPF ${mascararCPF(c.cpf)} • cliente desde ${dataBR(c.cadastro)}</p></div>
      <div class="nivel-card"><p class="pretitulo">Nível ${escapeHTML(nivel.atual.nome)}</p><div class="progresso progresso--dourado"><span style="width:${nivel.progresso}%"></span></div><small>${nivel.proximo ? `Faltam ${nivel.proximo.min - c.pontosTotais} pontos para o nível ${nivel.proximo.nome}` : "Você está no nível máximo!"}</small></div>
      <button class="btn btn-contorno btn-sm" data-acao="sair"><i data-lucide="log-out"></i> Sair</button>
    </section>
    ${aniversario ? `<p class="msg msg--ok"><i data-lucide="cake"></i> Feliz aniversário! Use o cupom <strong>ANIVER15</strong> neste mês.</p>` : ""}
    <div class="kpis">
      <a class="kpi" href="meus-pedidos.html"><i data-lucide="package"></i><span><strong>${andamento.length}</strong>Pedidos em andamento</span></a>
      <a class="kpi" href="favoritos.html"><i data-lucide="heart"></i><span><strong>${c.favoritos.length}</strong>Produtos favoritos</span></a>
      <a class="kpi" href="fidelidade.html"><i data-lucide="gem"></i><span><strong>${c.pontos}</strong>Pontos • ${cupons} cupons</span></a>
      <a class="kpi" href="minhas-amostras.html"><i data-lucide="calendar-heart"></i><span><strong>${proxAg.length}</strong>${proxAg[0] ? `Próxima: ${dataBR(proxAg[0].data)}` : "Consultorias e amostras"}</span></a>
    </div>
    <div class="grade-painel">
      <section class="card"><div class="card__topo"><h2 class="h3"><i data-lucide="package"></i> Meus últimos pedidos</h2><a class="ver-todos" href="meus-pedidos.html">Ver todos</a></div>
        ${pedidos.length ? `<ul class="lista-pedidos">${pedidos.slice(0, 4).map(p => `<li><a href="meus-pedidos.html?pedido=${p.numero}"><span class="mini-imgs">${p.itens.slice(0, 3).map(i => `<img src="${imagemProduto(getProdutoPorId(i.produtoId))}" alt="">`).join("")}</span><span><strong>#${p.numero}</strong><small>${dataBR(p.data)} • ${ROTULO_CANAL[p.canal]}</small></span><span class="lista-pedidos__dir">${badgeStatusPedido(p.status)}<strong>${moeda(p.total)}</strong></span></a></li>`).join("")}</ul>` : estadoVazio("package", "Nenhum pedido ainda", "Seus pedidos aparecerão aqui.", `<a class="btn btn-primario btn-sm" href="catalogo.html">Ir às compras</a>`)}
      </section>
      <section class="card"><div class="card__topo"><h2 class="h3"><i data-lucide="bell"></i> Notificações</h2></div>
        ${notifs.length ? `<ul class="lista-notif">${notifs.slice(0, 5).map(n => `<li class="${n.lida ? "" : "nao-lida"}"><a href="${n.link || "#"}"><i data-lucide="bell-ring"></i><span>${escapeHTML(n.texto)}<small>${dataHoraBR(n.data)}</small></span></a></li>`).join("")}</ul>` : `<p class="texto-suave">Nenhuma notificação.</p>`}
      </section>
    </div>
    ${c.carrinho.length ? `<section class="card destaque-sacola"><i data-lucide="shopping-bag"></i><div><h2 class="h3">Você deixou ${c.carrinho.reduce((t, i) => t + i.qtd, 0)} item(ns) na sacola</h2><p class="texto-suave">${c.carrinho.map(i => escapeHTML((getProdutoPorId(i.produtoId) || {}).nome)).join(", ")}</p></div><a class="btn btn-primario" href="carrinho.html">Finalizar compra</a></section>` : ""}
    <section class="card"><div class="card__topo"><h2 class="h3"><i data-lucide="sparkles"></i> Recomendados para você</h2><a class="ver-todos" href="quiz-fragrancia.html">Refazer quiz</a></div>
      <div class="grade-produtos">${recomendarProdutos(c.id, 4).map(p => cardProduto(p)).join("")}</div></section>
    <section class="card"><div class="card__topo"><h2 class="h3"><i data-lucide="refresh-ccw"></i> Hora de repor</h2></div>
      ${repor.length ? `<ul class="repor">${repor.slice(0, 4).map(i => { const p = getProdutoPorId(i.produtoId); return p ? `<li>${cardMini(p, `<small class="texto-suave">Comprado em ${dataBR(i.data)}</small>`)}<button class="btn btn-secundario btn-sm" data-acao="add-sacola" data-id="${p.id}" data-var="${i.variacaoId}">Comprar novamente</button></li>` : ""; }).join("")}</ul>` : `<p class="texto-suave">Quando seus produtos estiverem perto de acabar, avisaremos aqui.</p>`}
    </section>`;
}

/* ---------- Favoritos ---------- */
function paginaFavoritos(c) {
  const desenhar = () => {
    const cli = clienteAtual();
    const prods = cli.favoritos.map(getProdutoPorId).filter(Boolean);
    if (!prods.length) { app().innerHTML = `<div class="card">${estadoVazio("heart", "Sua lista de desejos está vazia", "Toque no coração dos produtos para salvá-los aqui.", `<a class="btn btn-primario" href="catalogo.html">Explorar produtos</a>`)}</div>`; icones(); return; }
    app().innerHTML = `
      <div class="card"><div class="card__topo"><p class="mb-0"><strong>${prods.length}</strong> produto(s) salvos</p>
        <div class="linha-flex"><button class="btn btn-contorno btn-sm" id="comparar-sel"><i data-lucide="columns-3"></i> Comparar selecionados</button><button class="btn btn-contorno btn-sm" id="compartilhar"><i data-lucide="share-2"></i> Compartilhar lista</button></div></div>
        <div class="grade-produtos">${prods.map(p => {
          const v = precoBase(p);
          const aviso = v.precoAntigo ? `<span class="badge badge--ok"><i data-lucide="trending-down"></i> Preço baixou!</span>` : produtoEsgotado(p) ? `<span class="badge badge--erro">Esgotado</span>` : estoqueTotal(p) < 10 ? `<span class="badge badge--aviso">Poucas unidades</span>` : "";
          return `<div class="fav-item"><label class="check fav-item__sel"><input type="checkbox" value="${p.id}" data-sel> <span>Selecionar</span></label>${aviso ? `<div class="fav-item__aviso">${aviso}</div>` : ""}${cardProduto(p)}<button class="link-btn" data-remover="${p.id}"><i data-lucide="trash-2"></i> Remover</button></div>`;
        }).join("")}</div></div>`;
    icones();
    document.getElementById("comparar-sel").addEventListener("click", () => {
      const sel = [...app().querySelectorAll("[data-sel]:checked")].map(i => i.value);
      if (sel.length < 2) return toast("Selecione de 2 a 3 produtos.", "erro");
      DB.set("comparar", sel.slice(0, CONFIG.MAX_COMPARAR)); location.href = "comparar.html";
    });
    document.getElementById("compartilhar").addEventListener("click", () => {
      const link = location.origin + location.pathname.replace("favoritos.html", "catalogo.html") + "?q=" + encodeURIComponent(prods[0].linha);
      abrirModal({ titulo: "Compartilhar lista de desejos", html: `<p>Link demonstrativo da sua lista:</p><div class="campo-acao"><input readonly value="${escapeHTML(link)}&lista=${cli.id}" aria-label="Link da lista"></div><a class="btn btn-whatsapp" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent("Minha lista de desejos: " + link)}"><i data-lucide="message-circle"></i> Enviar pelo WhatsApp</a><p class="nota-demo">Link ilustrativo.</p>` });
    });
  };
  app().addEventListener("click", e => { const r = e.target.closest("[data-remover]"); if (r) { alternarFavorito(r.dataset.remover); toast("Removido dos favoritos.", "info"); desenhar(); } });
  document.addEventListener("favoritos-alterados", desenhar);
  desenhar();
}

/* ---------- Pedidos ---------- */
function paginaPedidos(c) {
  const pedidos = getPedidos({ clienteId: c.id });
  app().innerHTML = pedidos.length ? `
    <div class="card"><div class="card__topo"><p class="mb-0"><strong>${pedidos.length}</strong> pedidos</p>
      <label class="sr-only" for="filtro-status">Filtrar por status</label><select id="filtro-status" class="input input--sm"><option value="">Todos os status</option>${Object.entries(ROTULO_STATUS_PEDIDO).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></div>
    <div class="tabela-wrap"><table class="tabela"><thead><tr><th>Pedido</th><th>Data</th><th>Itens</th><th>Total</th><th>Pagamento</th><th>Canal</th><th>Status</th><th><span class="sr-only">Ações</span></th></tr></thead>
    <tbody id="tb-pedidos"></tbody></table></div></div>` : `<div class="card">${estadoVazio("package", "Você ainda não fez pedidos", "Que tal começar pelos mais vendidos?", `<a class="btn btn-primario" href="catalogo.html?ordem=vendidos">Ver produtos</a>`)}</div>`;
  const tb = document.getElementById("tb-pedidos");
  const desenhar = st => {
    tb.innerHTML = pedidos.filter(p => !st || p.status === st).map(p => `<tr><td><strong>#${p.numero}</strong></td><td>${dataBR(p.data)}</td><td><span class="mini-imgs">${p.itens.slice(0, 3).map(i => `<img src="${imagemProduto(getProdutoPorId(i.produtoId))}" alt="${escapeHTML(i.nome)}">`).join("")}</span></td><td>${moeda(p.total)}</td><td>${ROTULO_PAGAMENTO[p.pagamento.tipo]}</td><td><span class="badge"><i data-lucide="${ICONE_CANAL[p.canal]}"></i>${ROTULO_CANAL[p.canal]}</span></td><td>${badgeStatusPedido(p.status)}</td><td><button class="btn btn-contorno btn-sm" data-pedido="${p.numero}">Detalhes</button></td></tr>`).join("") || `<tr><td colspan="8">Nenhum pedido com esse status.</td></tr>`;
    icones(); tabelasResponsivas();
  };
  if (tb) {
    desenhar("");
    document.getElementById("filtro-status").addEventListener("change", e => desenhar(e.target.value));
    app().addEventListener("click", e => { const b = e.target.closest("[data-pedido]"); if (b) detalhePedido(getPedidoPorNumero(b.dataset.pedido)); });
    if (param("pedido")) detalhePedido(getPedidoPorNumero(param("pedido")));
  }
}

function detalhePedido(p) {
  if (!p) return;
  const etapas = p.entrega.tipo === "envio" ? ETAPAS_ENVIO : ETAPAS_RETIRADA;
  const feitas = p.historico.map(h => h.etapa);
  const m = abrirModal({
    titulo: `Pedido #${p.numero}`, largura: "modal--largo",
    html: `<div class="detalhe-pedido">
      <div><h3 class="h3">Acompanhamento</h3><ol class="linha-tempo">${etapas.map(e => { const h = p.historico.find(x => x.etapa === e); const ultima = feitas[feitas.length - 1] === e; return `<li class="linha-tempo__item ${h ? "feito" : "pendente"}${ultima ? " atual" : ""}"><span class="linha-tempo__ponto">${h ? '<i data-lucide="check"></i>' : ""}</span><p class="linha-tempo__titulo">${e === "entregue" && p.entrega.tipo === "retirada" ? "Retirado" : ROTULO_STATUS_PEDIDO[e]}</p><p class="linha-tempo__meta">${h ? `${dataHoraBR(h.data)} • ${escapeHTML(h.responsavel)}` : "Aguardando"}</p></li>`; }).join("")}</ol></div>
      <div><h3 class="h3">Itens</h3><ul class="resumo-itens">${p.itens.map(i => `<li><img src="${imagemProduto(getProdutoPorId(i.produtoId))}" alt=""><span>${escapeHTML(i.nome)}<small>${escapeHTML(i.variacao)} • ${i.qtd}x</small></span><strong>${moeda(i.preco * i.qtd)}</strong></li>`).join("")}</ul>
        <dl class="totais"><div><dt>Subtotal</dt><dd>${moeda(p.subtotal)}</dd></div>${p.desconto ? `<div class="desconto"><dt>Descontos</dt><dd>- ${moeda(p.desconto)}</dd></div>` : ""}<div><dt>Frete</dt><dd>${p.frete ? moeda(p.frete) : "Grátis"}</dd></div><div class="total"><dt>Total</dt><dd>${moeda(p.total)}</dd></div></dl>
        <p class="texto-suave">${ROTULO_PAGAMENTO[p.pagamento.tipo]}${p.pagamento.parcelas > 1 ? ` em ${p.pagamento.parcelas}x` : ""} (simulado) • ${ROTULO_CANAL[p.canal]}${p.entrega.tipo === "retirada" ? ` • Retirada na ${escapeHTML(getLojaPorId(p.entrega.lojaId).nome)}` : ""}</p></div>
    </div>`,
    acoes: [
      { texto: "Solicitar troca/devolução", classe: "btn-claro", acao: f => { f(); trocaDevolucao(p); } },
      { texto: "Avaliar produtos", classe: "btn-contorno", acao: () => (location.href = "produto.html?id=" + p.itens[0].produtoId + "#abas-produto") },
      { texto: "Comprar novamente", classe: "btn-primario", acao: f => { p.itens.forEach(i => adicionarAoCarrinho(i.produtoId, i.variacaoId, i.qtd)); f(); toast("Itens adicionados à sacola."); abrirMiniCarrinho(); } }
    ]
  });
}
function trocaDevolucao(p) {
  const dias = Math.floor((Date.now() - new Date(p.data)) / 864e5);
  abrirModal({
    titulo: "Troca ou devolução", html: `
      <p>Pedido #${p.numero} • realizado há ${dias} dia(s). ${dias <= 30 ? `<span class="badge badge--ok">Dentro do prazo de 30 dias</span>` : `<span class="badge badge--erro">Fora do prazo</span>`}</p>
      <div class="campo"><label for="tr-item">Item</label><select id="tr-item">${p.itens.map(i => `<option>${escapeHTML(i.nome)}</option>`).join("")}</select></div>
      <div class="campo"><label for="tr-tipo">Solicitação</label><select id="tr-tipo"><option>Troca</option><option>Devolução</option></select></div>
      <div class="campo"><label for="tr-motivo">Motivo</label><select id="tr-motivo"><option>Não gostei da fragrância</option><option>Produto com avaria</option><option>Recebi o produto errado</option><option>Arrependimento da compra</option></select></div>
      <div class="campo"><label for="tr-obs">Detalhes</label><textarea id="tr-obs"></textarea></div>
      <p class="nota-demo">Formulário demonstrativo. Política de troca: AINDA EM DEFINIÇÃO.</p>`,
    acoes: [{ texto: "Cancelar" }, { texto: "Enviar solicitação", classe: "btn-primario", acao: f => { if (dias > 30) return toast("Este pedido está fora do prazo de troca.", "erro"); f(); toast("Solicitação enviada! Protocolo TR-" + p.numero + " (demonstração)."); } }]
  });
}

/* ---------- Amostras e consultorias ---------- */
function paginaMinhasAmostras(c) {
  const desenhar = () => {
    const ags = getAgenda({ clienteId: c.id });
    const hoje = new Date().toISOString().slice(0, 10);
    const prox = ags.filter(a => ["agendada", "solicitada"].includes(a.status) && (a.data >= hoje || a.tipo === "amostra"));
    const ant = ags.filter(a => !prox.includes(a));
    const linha = a => `<tr><td><span class="badge badge--${a.tipo === "amostra" ? "rose" : "vinho"}">${a.tipo === "amostra" ? "Amostras" : a.tipo === "retirada" ? "Retirada" : "Consultoria"}</span></td><td>${a.tipo === "amostra" ? (a.produtos || []).map(id => escapeHTML((getProdutoPorId(id) || {}).nome)).join(", ") : escapeHTML(a.interesse)}</td><td>${escapeHTML(getLojaPorId(a.lojaId).nome)}</td><td>${dataBR(a.data)}${a.hora !== "—" ? " às " + a.hora : ""}</td><td>${a.atendenteId ? escapeHTML(getAtendentePorId(a.atendenteId).nome) : "—"}</td><td><span class="badge badge--${ROTULO_STATUS_AG[a.status][1]}">${ROTULO_STATUS_AG[a.status][0]}</span></td><td>${prox.includes(a) && a.tipo !== "retirada" ? `<div class="acoes">${a.tipo === "consultoria" ? `<button class="btn btn-contorno btn-sm" data-reagendar="${a.id}">Reagendar</button>` : ""}<button class="btn btn-claro btn-sm" data-cancelar="${a.id}">Cancelar</button></div>` : ""}</td></tr>`;
    const tabela = lista => lista.length ? `<div class="tabela-wrap"><table class="tabela"><thead><tr><th>Tipo</th><th>Produtos / interesse</th><th>Loja</th><th>Data</th><th>Consultora</th><th>Status</th><th><span class="sr-only">Ações</span></th></tr></thead><tbody>${lista.map(linha).join("")}</tbody></table></div>` : `<p class="texto-suave">Nada por aqui.</p>`;
    app().innerHTML = `<div class="linha-flex mb-2"><a class="btn btn-primario btn-sm" href="amostras.html"><i data-lucide="sparkles"></i> Solicitar amostras</a><a class="btn btn-contorno btn-sm" href="amostras.html#consultoria"><i data-lucide="calendar-plus"></i> Agendar consultoria</a></div>
      <section class="card"><h2 class="h3">Próximas</h2>${tabela(prox)}</section><section class="card"><h2 class="h3">Anteriores</h2>${tabela(ant)}</section>`;
    icones(); tabelasResponsivas();
  };
  app().addEventListener("click", async e => {
    const cc = e.target.closest("[data-cancelar]"), rr = e.target.closest("[data-reagendar]");
    if (cc && await confirmar("Cancelar agendamento", "Tem certeza que deseja cancelar? Esta ação não pode ser desfeita.", "Cancelar agendamento", true)) {
      const a = getAgenda().find(x => x.id === cc.dataset.cancelar); a.status = "cancelada"; salvarAgendamento(a); toast("Agendamento cancelado.", "info"); desenhar();
    }
    if (rr) {
      const a = getAgenda().find(x => x.id === rr.dataset.reagendar);
      abrirModal({ titulo: "Reagendar consultoria", html: `<div class="campo"><label for="re-data">Nova data</label><input type="date" id="re-data" min="${new Date().toISOString().slice(0, 10)}" value="${a.data}"></div><div class="campo"><label for="re-hora">Horário</label><select id="re-hora">${HORARIOS_CLI.map(h => `<option ${h === a.hora ? "selected" : ""}>${h}</option>`).join("")}</select></div>`,
        acoes: [{ texto: "Cancelar" }, { texto: "Confirmar", classe: "btn-primario", acao: f => { a.data = document.getElementById("re-data").value; a.hora = document.getElementById("re-hora").value; salvarAgendamento(a); f(); toast("Consultoria reagendada!"); desenhar(); } }] });
    }
  });
  desenhar();
}
const HORARIOS_CLI = ["10:00", "11:00", "12:00", "14:00", "15:00", "16:00", "17:00", "18:00"];

/* ---------- Fidelidade ---------- */
function paginaFidelidade(c) {
  const nivel = nivelFidelidade(c.pontosTotais);
  const pedidos = getPedidos({ clienteId: c.id });
  const hist = pedidos.map(p => ({ data: p.data, desc: `Compra #${p.numero}`, pts: p.pontos })).concat(c.pontosTotais > c.pontos ? [{ data: dt(10), desc: "Resgate: cupom R$ 20", pts: -(c.pontosTotais - c.pontos) }] : []).sort((a, b) => new Date(b.data) - new Date(a.data));
  const cupons = getCupons().filter(x => x.ativo);
  app().innerHTML = `
    <div class="grade-painel">
      <section class="card fidelidade-saldo"><p class="pretitulo">Seu saldo</p><p class="saldo">${c.pontos.toLocaleString("pt-BR")} <small>pontos</small></p><p class="texto-suave">Equivale a ${moeda(c.pontos * CONFIG.VALOR_PONTO)} em descontos</p>
        <p><span class="badge badge--dourado"><i data-lucide="crown"></i> Nível ${nivel.atual.nome}</span> ${escapeHTML(nivel.atual.beneficio)}</p>
        <div class="progresso progresso--dourado"><span style="width:${nivel.progresso}%"></span></div><small>${nivel.proximo ? `${c.pontosTotais} / ${nivel.proximo.min} para ${nivel.proximo.nome}` : "Nível máximo"}</small>
        <button class="btn btn-primario mt-1" id="resgatar" ${c.pontos < 400 ? "disabled" : ""}><i data-lucide="gift"></i> Resgatar 400 pontos por R$ 20</button></section>
      <section class="card"><h2 class="h3">Regras do programa</h2><ul class="regras">
        <li><i data-lucide="check"></i> ${CONFIG.PONTOS_POR_REAL} ponto a cada R$ 1 em compras (site, loja e WhatsApp).</li>
        <li><i data-lucide="check"></i> 100 pontos = ${moeda(100 * CONFIG.VALOR_PONTO)} de desconto.</li>
        ${CONFIG.NIVEIS.map(n => `<li><i data-lucide="gem"></i> <strong>${n.nome}</strong> (a partir de ${n.min} pts): ${escapeHTML(n.beneficio)}</li>`).join("")}
        <li><i data-lucide="calendar"></i> Pontos válidos por 12 meses.</li></ul><p class="nota-demo">Regras e nomes dos níveis: AINDA EM DEFINIÇÃO.</p></section>
    </div>
    <section class="card"><h2 class="h3"><i data-lucide="ticket-percent"></i> Cupons disponíveis</h2>
      <div class="cupons-grade">${cupons.map(x => { const v = validarCupom(x.codigo, 99999); return `<div class="cupom${v.ok ? "" : " cupom--off"}"><div><strong>${x.codigo}</strong><p>${escapeHTML(x.descricao)}</p><small>${v.ok ? `Válido até ${dataBR(x.validade)}${x.minimo ? ` • mínimo ${moeda(x.minimo)}` : ""}` : escapeHTML(v.mensagem)}</small></div>${v.ok ? `<button class="btn btn-secundario btn-sm" data-acao="copiar" data-texto="${x.codigo}"><i data-lucide="copy"></i> Copiar código</button>` : ""}</div>`; }).join("")}</div></section>
    <section class="card"><h2 class="h3">Histórico de pontos</h2>
      <div class="tabela-wrap"><table class="tabela"><thead><tr><th>Data</th><th>Descrição</th><th>Pontos</th></tr></thead><tbody>${hist.map(h => `<tr><td>${dataBR(h.data)}</td><td>${h.desc}</td><td class="${h.pts < 0 ? "negativo" : "positivo"}">${h.pts > 0 ? "+" : ""}${h.pts}</td></tr>`).join("") || `<tr><td colspan="3">Sem movimentações.</td></tr>`}</tbody></table></div></section>`;
  const r = document.getElementById("resgatar");
  r.addEventListener("click", async () => {
    if (!(await confirmar("Resgatar pontos", "Trocar 400 pontos por um cupom de R$ 20?", "Resgatar"))) return;
    const cli = clienteAtual(); cli.pontos -= 400; salvarCliente(cli);
    const cod = "PTS" + Math.random().toString(36).slice(2, 7).toUpperCase();
    salvarCupom({ codigo: cod, tipo: "valor", valor: 20, minimo: 100, validade: dt(-60).slice(0, 10), limite: 1, usos: 0, ativo: true, descricao: "Resgate de pontos — R$ 20 OFF" });
    toast(`Cupom ${cod} gerado!`); paginaFidelidade(cli); icones(); tabelasResponsivas();
  });
}

/* ---------- Perfil ---------- */
function paginaPerfil(c) {
  const tab = param("tab") || "dados";
  definirTituloPainel({ dados: "Meu perfil", olfativo: "Meu perfil olfativo", enderecos: "Endereços", privacidade: "Privacidade (LGPD)" }[tab] || "Meu perfil");
  const abas = [["dados", "Dados pessoais"], ["olfativo", "Perfil olfativo"], ["enderecos", "Endereços"], ["privacidade", "Privacidade"]];
  const pend = DB.get("quiz_pendente");
  if (pend) { c.perfilOlfativo = Object.assign(c.perfilOlfativo, { quiz: pend.familia, familias: [...new Set([pend.familia, ...pend.notas])] }); salvarCliente(c); DB.remove("quiz_pendente"); toast("Resultado do quiz salvo no seu perfil!"); }
  let corpo = "";
  if (tab === "dados") corpo = `<form id="f-dados" class="card" novalidate>
      <div class="campos-2"><div class="campo"><label for="p-nome">Nome completo</label><input id="p-nome" name="nome" value="${escapeHTML(c.nome)}"></div><div class="campo"><label for="p-cpf">CPF</label><input id="p-cpf" value="${mascararCPF(c.cpf)}" disabled><small class="campo__ajuda">Por segurança, o CPF é exibido mascarado.</small></div></div>
      <div class="campos-3"><div class="campo"><label for="p-nasc">Data de nascimento</label><input id="p-nasc" name="nascimento" type="date" value="${c.nascimento}"></div><div class="campo"><label for="p-tel">Telefone</label><input id="p-tel" name="telefone" value="${escapeHTML(c.telefone)}"></div><div class="campo"><label for="p-email">E-mail</label><input id="p-email" name="email" type="email" value="${escapeHTML(c.email)}"></div></div>
      <fieldset><legend>Preferências de contato</legend><div class="linha-flex">${[["whatsapp", "WhatsApp"], ["email", "E-mail"], ["sms", "SMS"]].map(([k, t]) => `<label class="check"><input type="checkbox" name="ct-${k}" ${c.contato[k] ? "checked" : ""}> <span>${t}</span></label>`).join("")}</div></fieldset>
      <div class="campo"><label for="p-pele">Tipo de pele</label><select id="p-pele" name="pele">${["", "normal", "seca", "oleosa", "mista", "sensível", "madura"].map(t => `<option value="${t}" ${c.tipoPele === t ? "selected" : ""}>${t || "Não informado"}</option>`).join("")}</select></div>
      <button class="btn btn-primario">Salvar alterações</button></form>`;
  if (tab === "olfativo") {
    const po = c.perfilOlfativo;
    corpo = `<div class="card"><div class="grade-2"><div>
      <p class="pretitulo">Resultado do quiz</p><h2>${po.quiz ? escapeHTML(po.quiz) : "Ainda não fez o quiz"}</h2>
      <a class="btn btn-secundario btn-sm" href="quiz-fragrancia.html"><i data-lucide="wand-sparkles"></i> ${po.quiz ? "Refazer" : "Fazer"} o quiz</a></div>
      <form id="f-olf"><fieldset><legend>Famílias preferidas</legend><div class="linha-flex">${["floral", "frutado", "amadeirado", "oriental/âmbar", "cítrico", "gourmand", "aquático"].map(f => `<label class="chip-check"><input type="checkbox" value="${f}" ${po.familias.includes(f) ? "checked" : ""}><span>${f}</span></label>`).join("")}</div></fieldset>
      <div class="campo"><label for="olf-notas">Notas preferidas (separe por vírgula)</label><input id="olf-notas" value="${escapeHTML(po.notas.join(", "))}"></div>
      <div class="campo"><label for="olf-int">Intensidade</label><select id="olf-int">${["", "suave", "moderada", "intensa"].map(i => `<option value="${i}" ${po.intensidade === i ? "selected" : ""}>${i || "Não informado"}</option>`).join("")}</select></div>
      <button class="btn btn-primario">Salvar perfil olfativo</button></form></div></div>
      <section class="card"><h2 class="h3">Combina com você</h2><div class="grade-produtos">${recomendarProdutos(c.id, 4).map(p => cardProduto(p)).join("")}</div></section>`;
  }
  if (tab === "enderecos") corpo = `<div class="card"><div class="enderecos">${c.enderecos.map((e, i) => `<div class="endereco${e.principal ? " endereco--principal" : ""}"><strong>${escapeHTML(e.apelido)}</strong>${e.principal ? ` <span class="badge badge--rose">Principal</span>` : ""}<p>${escapeHTML(e.rua)}, ${escapeHTML(e.numero)}<br>${escapeHTML(e.bairro)} — ${escapeHTML(e.cidade)}/${escapeHTML(e.uf)}<br>CEP ${escapeHTML(e.cep)}</p><div class="linha-flex">${e.principal ? "" : `<button class="link-btn" data-principal="${i}">Tornar principal</button>`}<button class="link-btn" data-rm-end="${i}">Remover</button></div></div>`).join("") || `<p class="texto-suave">Nenhum endereço cadastrado.</p>`}</div>
    <form id="f-end" class="mt-2" novalidate><h3>Novo endereço</h3><div class="campos-3"><div class="campo"><label for="en-ap">Apelido</label><input id="en-ap" name="apelido" placeholder="Casa, Trabalho…"></div><div class="campo"><label for="en-cep">CEP</label><input id="en-cep" name="cep" inputmode="numeric"></div><div class="campo"><label for="en-num">Número</label><input id="en-num" name="numero"></div></div>
      <div class="campos-3"><div class="campo"><label for="en-rua">Rua</label><input id="en-rua" name="rua"></div><div class="campo"><label for="en-bairro">Bairro</label><input id="en-bairro" name="bairro"></div><div class="campo"><label for="en-cid">Cidade</label><input id="en-cid" name="cidade"></div></div>
      <button class="btn btn-primario"><i data-lucide="plus"></i> Adicionar endereço</button><p class="nota-demo">Use endereços fictícios no protótipo.</p></form></div>`;
  if (tab === "privacidade") corpo = `<div class="card"><h2 class="h3"><i data-lucide="shield-check"></i> Consentimentos (LGPD)</h2>
      <label class="check"><input type="checkbox" checked disabled> <span>Termos de uso e política de privacidade (obrigatório)</span></label>
      <label class="check"><input type="checkbox" id="cs-mkt" ${c.consentimentos.marketing ? "checked" : ""}> <span>Receber ofertas e novidades</span></label>
      <label class="check"><input type="checkbox" id="cs-ck" ${c.consentimentos.cookies ? "checked" : ""}> <span>Cookies de personalização</span></label>
      <button class="btn btn-contorno btn-sm" id="salvar-cs">Salvar consentimentos</button></div>
    <div class="card"><h2 class="h3"><i data-lucide="download"></i> Seus dados</h2><p class="texto-suave">Você pode solicitar uma cópia ou a exclusão dos seus dados pessoais a qualquer momento.</p>
      <div class="linha-flex"><button class="btn btn-contorno btn-sm" id="exportar">Solicitar cópia dos dados</button><button class="btn btn-perigo btn-sm" id="excluir"><i data-lucide="trash-2"></i> Solicitar exclusão dos meus dados</button></div><p class="nota-demo">Solicitações demonstrativas — nada é excluído de fato.</p></div>`;
  app().innerHTML = `<nav class="abas" aria-label="Seções do perfil">${abas.map(([k, t]) => `<a class="aba${k === tab ? " ativa" : ""}" href="perfil-cliente.html${k === "dados" ? "" : "?tab=" + k}" ${k === tab ? 'aria-current="page"' : ""}>${t}</a>`).join("")}</nav>${corpo}`;

  const salvarCli = (fn, msg) => { const cli = clienteAtual(); fn(cli); salvarCliente(cli); toast(msg); paginaPerfil(cli); icones(); };
  const fd = document.getElementById("f-dados");
  if (fd) { mascaraTelefone(fd.telefone); fd.addEventListener("submit", e => { e.preventDefault(); limparErros(fd);
    if (fd.nome.value.trim().split(" ").length < 2) return erroCampo(fd.nome, "Informe nome e sobrenome.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fd.email.value)) return erroCampo(fd.email, "E-mail inválido.");
    if (fd.telefone.value.replace(/\D/g, "").length < 10) return erroCampo(fd.telefone, "Telefone inválido.");
    salvarCli(x => { x.nome = fd.nome.value.trim(); x.email = fd.email.value.trim(); x.telefone = fd.telefone.value; x.nascimento = fd.nascimento.value; x.tipoPele = fd.pele.value; x.contato = { whatsapp: fd["ct-whatsapp"].checked, email: fd["ct-email"].checked, sms: fd["ct-sms"].checked }; const s = getSessao(); s.nome = x.nome; DB.set("sessao", s); }, "Dados atualizados!");
  }); }
  const fo = document.getElementById("f-olf");
  if (fo) fo.addEventListener("submit", e => { e.preventDefault(); salvarCli(x => { x.perfilOlfativo.familias = [...fo.querySelectorAll("input[type=checkbox]:checked")].map(i => i.value); x.perfilOlfativo.notas = document.getElementById("olf-notas").value.split(",").map(s => s.trim()).filter(Boolean); x.perfilOlfativo.intensidade = document.getElementById("olf-int").value; }, "Perfil olfativo salvo!"); });
  const fe = document.getElementById("f-end");
  if (fe) {
    mascaraCEP(fe.cep);
    fe.addEventListener("submit", e => { e.preventDefault(); limparErros(fe); let ok = true;
      ["apelido", "rua", "numero", "bairro", "cidade"].forEach(k => { if (!fe[k].value.trim()) { erroCampo(fe[k], "Obrigatório."); ok = false; } });
      if (fe.cep.value.replace(/\D/g, "").length !== 8) { erroCampo(fe.cep, "CEP inválido."); ok = false; }
      if (ok) salvarCli(x => x.enderecos.push({ id: uid("e"), apelido: fe.apelido.value, rua: fe.rua.value, numero: fe.numero.value, bairro: fe.bairro.value, cidade: fe.cidade.value, uf: "UF", cep: fe.cep.value, principal: !x.enderecos.length }), "Endereço adicionado!");
    });
    app().querySelectorAll("[data-principal]").forEach(b => b.addEventListener("click", () => salvarCli(x => x.enderecos.forEach((en, i) => (en.principal = i === +b.dataset.principal)), "Endereço principal atualizado.")));
    app().querySelectorAll("[data-rm-end]").forEach(b => b.addEventListener("click", async () => { if (await confirmar("Remover endereço", "Deseja remover este endereço?", "Remover", true)) salvarCli(x => x.enderecos.splice(+b.dataset.rmEnd, 1), "Endereço removido."); }));
  }
  const scs = document.getElementById("salvar-cs");
  if (scs) {
    scs.addEventListener("click", () => salvarCli(x => { x.consentimentos.marketing = document.getElementById("cs-mkt").checked; x.consentimentos.cookies = document.getElementById("cs-ck").checked; }, "Consentimentos atualizados."));
    document.getElementById("exportar").addEventListener("click", () => toast("Solicitação registrada. Você receberá seus dados por e-mail em até 15 dias (demonstração).", "info"));
    document.getElementById("excluir").addEventListener("click", async () => {
      if (await confirmar("Solicitar exclusão de dados", "Sua solicitação será analisada conforme a LGPD. Pedidos com obrigação fiscal são mantidos pelo prazo legal. Deseja continuar?", "Solicitar exclusão", true)) {
        const l = DB.get("auditoria", []); l.push({ id: uid("lg"), data: new Date().toISOString(), usuario: c.nome, perfil: "cliente", clienteId: c.id, lojaId: "—", operacao: "exclusão (solicitação LGPD — demonstrativo)" }); DB.set("auditoria", l);
        toast("Solicitação de exclusão registrada (protocolo LGPD-" + c.id.toUpperCase() + ").", "info");
      }
    });
  }
}
