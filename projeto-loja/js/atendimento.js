/* =========================================================================
   atendimento.js — Registro de atendimento/venda, lista, minhas vendas
   e quadro kanban (arrastar cards entre status).
   Depende de atendente.js (STATUS_ATEND, badgeStatusAtend, enviarSacolaWhatsApp).
   ========================================================================= */

document.addEventListener("DOMContentLoaded", () => {
  if (window.ACESSO_NEGADO || document.body.dataset.page !== "atendimento") return;
  const s = getSessao();
  const tab = param("tab") || "novo";
  const abas = [["novo", "Novo atendimento", "plus-circle"], ["lista", "Atendimentos", "list"], ["kanban", "Quadro", "kanban-square"], ["vendas", "Minhas vendas", "trending-up"]];
  definirTituloPainel({ novo: "Atendimentos e vendas", lista: "Atendimentos", kanban: "Quadro de atendimentos", vendas: "Minhas vendas" }[tab]);
  const el = document.getElementById("conteudo");
  el.innerHTML = `<nav class="abas" aria-label="Seções">${abas.map(([k, t, i]) => `<a class="aba${k === tab ? " ativa" : ""}" href="atendimento.html${k === "novo" ? "" : "?tab=" + k}" ${k === tab ? 'aria-current="page"' : ""}>${t}</a>`).join("")}</nav><div id="at-corpo"></div>`;
  ({ novo: formAtendimento, lista: listaAtendimentos, kanban: kanbanAtendimentos, vendas: minhasVendas })[tab](s);
  icones(); tabelasResponsivas();
});

const corpoAt = () => document.getElementById("at-corpo");
const filtroAtend = s => (s.perfil === "atendente" ? { lojaId: s.lojaId } : {});

/* ---------- Formulário de atendimento/venda ---------- */
function formAtendimento(s, rascunho = null) {
  const r = rascunho || (param("editar") ? getAtendimentos().find(a => a.id === param("editar")) : null);
  let itens = r ? r.itens.map(i => Object.assign({}, i)) : [];
  let clienteId = r ? r.clienteId : param("cliente") || "";
  const lojas = getLojas(true);
  const agora = new Date(); const local = new Date(agora - agora.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  corpoAt().innerHTML = `
  <form id="f-at" class="atendimento" novalidate>
    <div class="atendimento__principal">
      <section class="card"><h2 class="h3"><i data-lucide="user"></i> Cliente</h2>
        <div class="campo campo--busca-cli"><label for="at-cli-busca">Buscar por CPF, nome ou telefone</label><input id="at-cli-busca" autocomplete="off" placeholder="Digite para buscar…"><div class="sugestoes-cli" id="at-cli-sug" hidden></div></div>
        <div id="at-cli-sel"></div>
        <p class="texto-suave">Cliente nova? <a href="buscar-cliente.html#f-rapido">Faça um cadastro rápido</a>.</p>
      </section>
      <section class="card"><h2 class="h3"><i data-lucide="store"></i> Dados do atendimento</h2>
        <div class="campos-2">
          <div class="campo"><label for="at-canal">Canal</label><select id="at-canal">${[["loja", "Loja física"], ["whatsapp", "WhatsApp"], ["instagram", "Instagram"], ["telefone", "Telefone"]].map(([v, t]) => `<option value="${v}" ${r && r.canal === v ? "selected" : ""}>${t}</option>`).join("")}</select></div>
          <div class="campo"><label for="at-loja">Loja</label><select id="at-loja" ${s.perfil === "atendente" ? "disabled" : ""}>${lojas.map(l => `<option value="${l.id}" ${(r ? r.lojaId : s.lojaId) === l.id ? "selected" : ""}>${escapeHTML(l.nome)}</option>`).join("")}</select></div>
          <div class="campo"><label for="at-atend">Atendente responsável</label><select id="at-atend" ${s.perfil === "atendente" ? "disabled" : ""}>${getAtendentes().filter(a => a.ativo).map(a => `<option value="${a.id}" ${(r ? r.atendenteId : s.id) === a.id ? "selected" : ""}>${escapeHTML(a.nome)}</option>`).join("")}</select></div>
          <div class="campo"><label for="at-data">Data e horário</label><input type="datetime-local" id="at-data" value="${r ? new Date(new Date(r.data) - agora.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : local}"></div>
        </div>
        <div class="campo"><label for="at-status">Status do atendimento</label><select id="at-status">${Object.entries(STATUS_ATEND).filter(([k]) => k !== "rascunho").map(([k, [t]]) => `<option value="${k}" ${(r ? r.status : "em-atendimento") === k ? "selected" : ""}>${t}</option>`).join("")}</select></div>
      </section>
      <section class="card"><h2 class="h3"><i data-lucide="package-search"></i> Produtos</h2>
        <div class="campo campo--busca-cli"><label for="at-prod-busca">Buscar no estoque da loja</label><input id="at-prod-busca" autocomplete="off" placeholder="Nome, marca ou SKU"><div class="sugestoes-cli" id="at-prod-sug" hidden></div></div>
        <div id="at-itens"></div>
      </section>
      <section class="card"><h2 class="h3"><i data-lucide="gift"></i> Entrega, amostras e observações</h2>
        <div class="campos-2">
          <div class="campo"><label for="at-entrega">Entrega</label><select id="at-entrega"><option value="retirada-imediata">Retirada imediata</option><option value="retirada-posterior">Retirada posterior</option><option value="envio">Envio</option></select></div>
          <div class="campo"><label for="at-amostras">Amostras entregues</label><select id="at-amostras" multiple size="3">${getProdutos().filter(p => p.amostra).map(p => `<option value="${p.id}" ${r && r.amostras.includes(p.id) ? "selected" : ""}>${escapeHTML(p.nome)}</option>`).join("")}</select><small class="campo__ajuda">Ctrl/Cmd + clique para várias.</small></div>
        </div>
        <label class="check"><input type="checkbox" id="at-presente" ${r && r.presente ? "checked" : ""}> <span>Embalagem para presente</span></label>
        <div class="campo"><label for="at-obs">Observações</label><textarea id="at-obs" placeholder="Ex.: prefere notas doces">${r ? escapeHTML(r.observacoes) : ""}</textarea></div>
        <p class="dado-sensivel"><strong><i data-lucide="shield-alert"></i> Atenção</strong>Informações sobre alergias ou sensibilidades são dados sensíveis (LGPD). Registre apenas o necessário e com consentimento. No protótipo, use somente dados fictícios.</p>
      </section>
    </div>
    <aside class="card atendimento__resumo">
      <h2 class="h3">Resumo</h2>
      <div class="campos-2"><div class="campo"><label for="at-desc-tipo">Desconto</label><select id="at-desc-tipo"><option value="pct">%</option><option value="valor">R$</option></select></div><div class="campo"><label for="at-desc">Valor</label><input id="at-desc" type="number" min="0" step="0.01" value="0"></div></div>
      <div class="campo"><label for="at-cupom">Cupom</label><input id="at-cupom" placeholder="Opcional"></div>
      <div class="campos-2"><div class="campo"><label for="at-pag">Pagamento (simulado)</label><select id="at-pag"><option value="pix">Pix</option><option value="cartao">Cartão</option><option value="dinheiro">Dinheiro</option></select></div><div class="campo" id="campo-parc"><label for="at-parc">Parcelas</label><select id="at-parc">${Array.from({ length: CONFIG.PARCELAS_MAX }, (_, i) => `<option value="${i + 1}">${i + 1}x</option>`).join("")}</select></div></div>
      <dl class="totais" id="at-totais"></dl>
      <button type="submit" class="btn btn-primario btn-bloco" data-tipo="finalizar"><i data-lucide="check-circle-2"></i> Finalizar venda</button>
      <button type="submit" class="btn btn-contorno btn-bloco" data-tipo="rascunho"><i data-lucide="save"></i> Salvar como rascunho</button>
      <button type="submit" class="btn btn-whatsapp btn-bloco" data-tipo="sacola"><i data-lucide="send"></i> Enviar sacola para a cliente</button>
      <button type="button" class="btn btn-claro btn-bloco" id="at-cancelar">Cancelar</button>
      <p class="nota-demo">Pagamento simulado. A venda baixa o estoque da loja e entra na jornada da cliente.</p>
    </aside>
  </form>`;
  const loja = () => document.getElementById("at-loja").value;
  const calc = () => {
    const sub = itens.reduce((t, i) => t + i.preco * i.qtd, 0);
    const dv = +document.getElementById("at-desc").value || 0;
    let desc = document.getElementById("at-desc-tipo").value === "pct" ? sub * Math.min(dv, 100) / 100 : Math.min(dv, sub);
    let cupomOk = null; const cod = document.getElementById("at-cupom").value.trim();
    if (cod) { const v = validarCupom(cod, sub); if (v.ok && v.cupom.tipo !== "frete") { cupomOk = v.cupom; desc += v.cupom.tipo === "percentual" ? sub * v.cupom.valor / 100 : v.cupom.valor; } }
    const presente = document.getElementById("at-presente").checked ? CONFIG.EMBALAGEM_PRESENTE : 0;
    const total = Math.max(0, sub - desc + presente);
    document.getElementById("at-totais").innerHTML = `<div><dt>Subtotal</dt><dd>${moeda(sub)}</dd></div>${desc ? `<div class="desconto"><dt>Descontos${cupomOk ? " (" + cupomOk.codigo + ")" : ""}</dt><dd>- ${moeda(desc)}</dd></div>` : ""}${presente ? `<div><dt>Presente</dt><dd>${moeda(presente)}</dd></div>` : ""}<div class="total"><dt>Valor final</dt><dd>${moeda(total)}</dd></div>`;
    document.getElementById("campo-parc").hidden = document.getElementById("at-pag").value !== "cartao";
    return { sub, desc: +desc.toFixed(2), total: +total.toFixed(2), cupom: cupomOk ? cupomOk.codigo : null };
  };
  const desenharItens = () => {
    document.getElementById("at-itens").innerHTML = itens.length ? `<ul class="lista-sacola">${itens.map((i, idx) => { const p = getProdutoPorId(i.produtoId); const v = getVariacao(p, i.variacaoId); return `<li class="item-sacola item-sacola--compacto"><img src="${imagemProduto(p, { cor: v.cor })}" alt=""><div class="item-sacola__info"><strong class="item-sacola__nome">${escapeHTML(p.nome)}</strong>
      ${p.variacoes.length > 1 ? `<label class="sr-only" for="var-${idx}">Variação</label><select id="var-${idx}" class="input input--sm" data-var-idx="${idx}">${p.variacoes.map(x => `<option value="${x.id}" ${x.id === v.id ? "selected" : ""}>${escapeHTML(x.rotulo)} (${estoqueVariacao(x, loja())} na loja)</option>`).join("")}</select>` : `<p class="item-sacola__var">${escapeHTML(v.rotulo)} • ${estoqueVariacao(v, loja())} na loja</p>`}
      <div class="item-sacola__linha"><div class="qtd"><button type="button" data-q="-1" data-idx="${idx}" aria-label="Diminuir"><i data-lucide="minus"></i></button><input type="number" value="${i.qtd}" min="1" data-qi="${idx}" aria-label="Quantidade"><button type="button" data-q="1" data-idx="${idx}" aria-label="Aumentar"><i data-lucide="plus"></i></button></div><strong>${moeda(i.preco * i.qtd)}</strong><button type="button" class="btn-icone" data-rm="${idx}" aria-label="Remover"><i data-lucide="trash-2"></i></button></div></div></li>`; }).join("")}</ul>` : `<p class="texto-suave">Nenhum produto adicionado.</p>`;
    icones(); calc();
  };
  const desenharCliente = () => {
    const c = getClientePorId(clienteId);
    document.getElementById("at-cli-sel").innerHTML = c ? `<div class="cliente-sel"><span class="avatar">${iniciais(c.nome)}</span><div><strong>${escapeHTML(c.nome)}</strong><small>${mascararCPF(c.cpf)} • ${mascararTelefone(c.telefone)} • ${nivelFidelidade(c.pontosTotais).atual.nome}</small>${c.perfilOlfativo.familias.length ? `<small>Prefere: ${c.perfilOlfativo.familias.join(", ")}</small>` : ""}</div><a class="btn btn-contorno btn-sm" href="ficha-cliente.html?id=${c.id}" target="_blank">Ficha</a><button type="button" class="btn-icone" id="trocar-cli" aria-label="Trocar cliente"><i data-lucide="x"></i></button></div>${c.carrinho.length && !itens.length ? `<button type="button" class="btn btn-secundario btn-sm mt-1" id="puxar-sacola"><i data-lucide="shopping-cart"></i> Trazer sacola do site (${c.carrinho.length} itens)</button>` : ""}` : "";
    icones();
  };
  // busca de cliente
  const bc = document.getElementById("at-cli-busca"), sc = document.getElementById("at-cli-sug");
  bc.addEventListener("input", () => {
    const t = bc.value.trim(); if (t.length < 2) { sc.hidden = true; return; }
    const l = buscarClientes(t, s.perfil === "atendente" ? s.lojaId : null).slice(0, 6);
    sc.innerHTML = l.map(c => `<button type="button" data-cli="${c.id}"><strong>${escapeHTML(c.nome)}</strong><small>${mascararCPF(c.cpf)} • ${mascararTelefone(c.telefone)}</small></button>`).join("") || `<p>Nenhuma cliente encontrada nesta loja.</p>`;
    sc.hidden = false;
  });
  // busca de produto
  const bp = document.getElementById("at-prod-busca"), sp = document.getElementById("at-prod-sug");
  bp.addEventListener("input", () => {
    const t = bp.value.trim().toLowerCase(); if (t.length < 2) { sp.hidden = true; return; }
    const l = getProdutos().filter(p => (p.nome + p.sku + getMarcaPorId(p.marca).nome).toLowerCase().includes(t)).slice(0, 6);
    sp.innerHTML = l.map(p => { const n = estoqueTotal(p, loja()); return `<button type="button" data-prod="${p.id}" ${n ? "" : "disabled"}><img src="${imagemProduto(p)}" alt=""><span><strong>${escapeHTML(p.nome)}</strong><small>${p.sku} • ${moeda(precoBase(p).preco)} • ${n ? n + " na loja" : "sem estoque na loja"}</small></span></button>`; }).join("") || `<p>Nenhum produto.</p>`;
    sp.hidden = false;
  });
  const f = document.getElementById("f-at");
  f.addEventListener("click", e => {
    const t = e.target;
    const cli = t.closest("[data-cli]"); if (cli) { clienteId = cli.dataset.cli; sc.hidden = true; bc.value = ""; desenharCliente(); }
    const pr = t.closest("[data-prod]"); if (pr) { const p = getProdutoPorId(pr.dataset.prod); const v = p.variacoes.find(x => estoqueVariacao(x, loja()) > 0) || p.variacoes[0]; const ex = itens.find(i => i.variacaoId === v.id); if (ex) ex.qtd++; else itens.push({ produtoId: p.id, variacaoId: v.id, nome: p.nome, variacao: v.rotulo, qtd: 1, preco: v.preco }); sp.hidden = true; bp.value = ""; desenharItens(); }
    const q = t.closest("[data-q]"); if (q) { const it = itens[+q.dataset.idx]; const v = getVariacao(getProdutoPorId(it.produtoId), it.variacaoId); const n = it.qtd + +q.dataset.q; if (n < 1) itens.splice(+q.dataset.idx, 1); else if (n > estoqueVariacao(v, loja())) toast("Estoque insuficiente na loja.", "erro"); else it.qtd = n; desenharItens(); }
    const rm = t.closest("[data-rm]"); if (rm) { itens.splice(+rm.dataset.rm, 1); desenharItens(); }
    if (t.closest("#trocar-cli")) { clienteId = ""; desenharCliente(); bc.focus(); }
    if (t.closest("#puxar-sacola")) { const c = getClientePorId(clienteId); itens = itensDetalhados(c.carrinho).map(i => ({ produtoId: i.produtoId, variacaoId: i.variacaoId, nome: i.produto.nome, variacao: i.variacao.rotulo, qtd: i.qtd, preco: i.variacao.preco })); desenharItens(); desenharCliente(); toast("Sacola do site carregada."); }
  });
  f.addEventListener("change", e => {
    const vi = e.target.closest("[data-var-idx]"); if (vi) { const it = itens[+vi.dataset.varIdx]; const v = getVariacao(getProdutoPorId(it.produtoId), vi.value); Object.assign(it, { variacaoId: v.id, variacao: v.rotulo, preco: v.preco }); desenharItens(); return; }
    const qi = e.target.closest("[data-qi]"); if (qi) { itens[+qi.dataset.qi].qtd = Math.max(1, +qi.value || 1); desenharItens(); return; }
    if (e.target.id === "at-loja") desenharItens();
    calc();
  });
  f.addEventListener("input", e => { if (["at-desc", "at-cupom"].includes(e.target.id)) calc(); });
  document.getElementById("at-cancelar").addEventListener("click", async () => { if (await confirmar("Cancelar atendimento", "Os dados preenchidos serão descartados.", "Descartar", true)) location.href = "atendente.html"; });
  f.addEventListener("submit", e => {
    e.preventDefault();
    const tipo = (e.submitter || {}).dataset ? e.submitter.dataset.tipo : "finalizar";
    if (!clienteId) return toast("Selecione a cliente.", "erro");
    if (tipo !== "rascunho" && !itens.length) return toast("Adicione pelo menos um produto.", "erro");
    const t = calc();
    const dados = {
      id: r ? r.id : null, clienteId, canal: document.getElementById("at-canal").value, lojaId: loja(), atendenteId: document.getElementById("at-atend").value,
      data: new Date(document.getElementById("at-data").value || Date.now()).toISOString(), itens, subtotal: +t.sub.toFixed(2), desconto: t.desc, total: t.total, cupom: t.cupom,
      pagamento: { tipo: document.getElementById("at-pag").value, parcelas: +document.getElementById("at-parc").value }, entrega: document.getElementById("at-entrega").value,
      presente: document.getElementById("at-presente").checked, amostras: [...document.getElementById("at-amostras").selectedOptions].map(o => o.value),
      observacoes: document.getElementById("at-obs").value, status: tipo === "rascunho" ? "rascunho" : tipo === "sacola" ? "sacola-enviada" : document.getElementById("at-status").value === "nao-convertido" ? "nao-convertido" : "concluido"
    };
    const c = getClientePorId(clienteId);
    if (tipo === "finalizar" && dados.status === "concluido") {
      const ped = criarPedido({ clienteId, itens, subtotal: dados.subtotal, desconto: dados.desconto, frete: 0, total: dados.total, pagamento: dados.pagamento, canal: dados.canal, lojaId: dados.lojaId, atendenteId: dados.atendenteId, entrega: { tipo: dados.entrega === "envio" ? "envio" : "retirada", lojaId: dados.entrega === "envio" ? null : dados.lojaId }, cupom: dados.cupom, presente: dados.presente });
      if (dados.entrega === "retirada-imediata") { ped.status = "entregue"; ["separacao", "pronto-retirada", "entregue"].forEach(et => ped.historico.push({ etapa: et, data: new Date().toISOString(), responsavel: getAtendentePorId(dados.atendenteId).nome })); salvarPedido(ped); }
      dados.pedido = ped.numero;
      // Itens comprados na loja saem da sacola do site (jornada contínua)
      const cli = getClientePorId(clienteId);
      cli.carrinho = cli.carrinho.filter(ci => !itens.some(i => i.variacaoId === ci.variacaoId)); salvarCliente(cli);
      registrarAuditoria("venda", clienteId);
      salvarAtendimento(dados);
      abrirModal({ titulo: "Venda concluída!", html: `<p>Pedido <strong>#${ped.numero}</strong> registrado para <strong>${escapeHTML(c.nome)}</strong> • ${moeda(ped.total)}.</p><ul class="regras"><li><i data-lucide="check"></i> Estoque da ${escapeHTML(getLojaPorId(dados.lojaId).nome)} atualizado</li><li><i data-lucide="check"></i> Registro adicionado à linha do tempo da cliente</li><li><i data-lucide="check"></i> ${ped.pontos} pontos creditados</li></ul>`, acoes: [{ texto: "Novo atendimento", classe: "btn-contorno", acao: () => (location.href = "atendimento.html") }, { texto: "Ver ficha", classe: "btn-primario", acao: () => (location.href = "ficha-cliente.html?id=" + clienteId) }] });
    } else {
      salvarAtendimento(dados);
      adicionarEventoJornada({ clienteId, canal: dados.canal, lojaId: dados.lojaId, tipo: "atendimento", descricao: `Atendimento ${dados.status === "rascunho" ? "salvo como rascunho" : STATUS_ATEND[dados.status][0].toLowerCase()} por ${getAtendentePorId(dados.atendenteId).nome}.`, detalhes: dados.observacoes });
      registrarAuditoria("edição", clienteId);
      if (tipo === "sacola") { c.carrinho = itens.map(i => ({ produtoId: i.produtoId, variacaoId: i.variacaoId, qtd: i.qtd })); c.carrinhoAtualizado = new Date().toISOString(); salvarCliente(c); enviarSacolaWhatsApp(c, itens); }
      else toast(dados.status === "rascunho" ? "Rascunho salvo." : "Atendimento registrado.");
      if (tipo === "rascunho") setTimeout(() => (location.href = "atendimento.html?tab=lista"), 800);
    }
  });
  desenharCliente(); desenharItens();
}

/* ---------- Lista ---------- */
function listaAtendimentos(s) {
  const l = getAtendimentos(filtroAtend(s));
  corpoAt().innerHTML = `<section class="card"><div class="card__topo"><p class="mb-0"><strong>${l.length}</strong> atendimentos ${s.perfil === "atendente" ? "da sua loja" : ""}</p><a class="btn btn-primario btn-sm" href="atendimento.html"><i data-lucide="plus"></i> Novo</a></div>
    <div class="tabela-wrap"><table class="tabela"><thead><tr><th>Data</th><th>Cliente</th><th>Canal</th><th>Atendente</th><th>Itens</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody>${l.map(a => `<tr><td>${dataHoraBR(a.data)}</td><td>${escapeHTML(nomeCliente(a.clienteId))}</td><td><span class="badge"><i data-lucide="${ICONE_CANAL[a.canal]}"></i>${ROTULO_CANAL[a.canal]}</span></td><td>${escapeHTML((getAtendentePorId(a.atendenteId) || {}).nome || "—")}</td><td>${a.itens.length}</td><td>${moeda(a.total)}</td><td>${badgeStatusAtend(a.status)}</td><td><div class="acoes"><a class="btn btn-contorno btn-sm" href="ficha-cliente.html?id=${a.clienteId}">Ficha</a>${["concluido"].includes(a.status) ? "" : `<a class="btn btn-claro btn-sm" href="atendimento.html?editar=${a.id}">Continuar</a>`}</div></td></tr>`).join("") || `<tr><td colspan="8">Nenhum atendimento.</td></tr>`}</tbody></table></div></section>`;
}

/* ---------- Kanban (arrastar e soltar + teclado) ---------- */
function kanbanAtendimentos(s) {
  const colunas = ["novo", "em-atendimento", "amostra-enviada", "sacola-enviada", "concluido", "nao-convertido"];
  const desenhar = () => {
    const l = getAtendimentos(filtroAtend(s));
    corpoAt().innerHTML = `<p class="texto-suave">Arraste os cards entre as colunas (ou use o seletor no card) para atualizar o status.</p><div class="kanban">${colunas.map(c => `<section class="kanban__col" data-col="${c}" aria-label="${STATUS_ATEND[c][0]}"><h3>${STATUS_ATEND[c][0]} <span class="badge">${l.filter(a => a.status === c).length}</span></h3><div class="kanban__lista">${l.filter(a => a.status === c).map(a => `<article class="kanban__card" draggable="true" data-id="${a.id}"><strong>${escapeHTML(nomeCliente(a.clienteId))}</strong><small><i data-lucide="${ICONE_CANAL[a.canal]}"></i> ${ROTULO_CANAL[a.canal]} • ${dataBR(a.data)}</small><span>${a.itens.map(i => escapeHTML(i.nome)).join(", ") || "Sem produtos"}</span><div class="kanban__rodape"><strong>${moeda(a.total)}</strong><label class="sr-only" for="mv-${a.id}">Mover para</label><select id="mv-${a.id}" class="input input--xs" data-mover="${a.id}">${colunas.map(x => `<option value="${x}" ${x === a.status ? "selected" : ""}>${STATUS_ATEND[x][0]}</option>`).join("")}</select></div></article>`).join("")}</div></section>`).join("")}</div>`;
    icones();
  };
  const mover = (id, st) => { const a = getAtendimentos().find(x => x.id === id); if (!a || a.status === st) return; a.status = st; salvarAtendimento(a); adicionarEventoJornada({ clienteId: a.clienteId, canal: a.canal, lojaId: a.lojaId, tipo: "atendimento", descricao: `Status do atendimento alterado para “${STATUS_ATEND[st][0]}”.` }); toast(`Movido para “${STATUS_ATEND[st][0]}”.`); desenhar(); };
  corpoAt().addEventListener("dragstart", e => { const c = e.target.closest(".kanban__card"); if (c) { e.dataTransfer.setData("text/plain", c.dataset.id); c.classList.add("arrastando"); } });
  corpoAt().addEventListener("dragend", e => { const c = e.target.closest(".kanban__card"); if (c) c.classList.remove("arrastando"); });
  corpoAt().addEventListener("dragover", e => { const col = e.target.closest(".kanban__col"); if (col) { e.preventDefault(); col.classList.add("alvo"); } });
  corpoAt().addEventListener("dragleave", e => { const col = e.target.closest(".kanban__col"); if (col && !col.contains(e.relatedTarget)) col.classList.remove("alvo"); });
  corpoAt().addEventListener("drop", e => { const col = e.target.closest(".kanban__col"); if (!col) return; e.preventDefault(); col.classList.remove("alvo"); mover(e.dataTransfer.getData("text/plain"), col.dataset.col); });
  corpoAt().addEventListener("change", e => { const sel = e.target.closest("[data-mover]"); if (sel) mover(sel.dataset.mover, sel.value); });
  desenhar();
}

/* ---------- Minhas vendas ---------- */
function minhasVendas(s) {
  const peds = s.perfil === "atendente" ? getPedidos({ atendenteId: s.id }) : getPedidos().filter(p => p.atendenteId);
  const total = peds.reduce((t, p) => t + p.total, 0);
  const porCanal = {}; peds.forEach(p => (porCanal[p.canal] = (porCanal[p.canal] || 0) + p.total));
  corpoAt().innerHTML = `<div class="kpis"><div class="kpi"><i data-lucide="wallet"></i><span><strong>${moeda(total)}</strong>Total vendido</span></div><div class="kpi"><i data-lucide="receipt"></i><span><strong>${peds.length}</strong>Vendas</span></div><div class="kpi"><i data-lucide="calculator"></i><span><strong>${moeda(peds.length ? total / peds.length : 0)}</strong>Ticket médio</span></div>${Object.entries(porCanal).slice(0, 1).map(([k, v]) => `<div class="kpi"><i data-lucide="${ICONE_CANAL[k]}"></i><span><strong>${moeda(v)}</strong>Canal principal: ${ROTULO_CANAL[k]}</span></div>`).join("")}</div>
    <section class="card"><div class="tabela-wrap"><table class="tabela"><thead><tr><th>Pedido</th><th>Data</th><th>Cliente</th><th>Canal</th><th>Pagamento</th><th>Total</th><th>Status</th></tr></thead><tbody>${peds.map(p => `<tr><td><strong>#${p.numero}</strong></td><td>${dataBR(p.data)}</td><td>${escapeHTML(nomeCliente(p.clienteId))}</td><td>${ROTULO_CANAL[p.canal]}</td><td>${ROTULO_PAGAMENTO[p.pagamento.tipo]}${p.pagamento.parcelas > 1 ? ` ${p.pagamento.parcelas}x` : ""}</td><td>${moeda(p.total)}</td><td><span class="badge">${ROTULO_STATUS_PEDIDO[p.status]}</span></td></tr>`).join("") || `<tr><td colspan="7">Nenhuma venda registrada.</td></tr>`}</tbody></table></div></section>`;
}
