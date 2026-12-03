/* =========================================================================
   atendente.js — Área da consultora de beleza
   Dashboard, carrinhos abandonados, notificações, perfil, busca de
   clientes, ficha completa da cliente (jornada) e agenda.
   Permissão demonstrativa: a atendente vê apenas clientes da própria loja.
   ========================================================================= */

document.addEventListener("DOMContentLoaded", () => {
  if (window.ACESSO_NEGADO) return;
  const s = getSessao(); if (!s) return;
  const pg = document.body.dataset.page;
  const acoes = { atendente: dashAtendente, "buscar-cliente": paginaBuscarCliente, "ficha-cliente": paginaFicha, agenda: paginaAgenda };
  if (acoes[pg]) { acoes[pg](s); icones(); tabelasResponsivas(); }
});

const conteudo = () => document.getElementById("conteudo");
const lojaDaSessao = s => (s.perfil === "atendente" ? s.lojaId : null);
function nomeCliente(id, ag) { const c = getClientePorId(id); return c ? c.nome : ag && ag.contato ? ag.contato.nome + " (visitante)" : "Visitante"; }

/** Carrinhos abandonados (sacola com itens parada há mais de 1 hora) */
function carrinhosAbandonados(lojaId) {
  return buscarClientes("", lojaId).filter(c => c.carrinho.length && c.carrinhoAtualizado && Date.now() - new Date(c.carrinhoAtualizado) > 3600000)
    .map(c => ({ c, itens: itensDetalhados(c.carrinho), total: itensDetalhados(c.carrinho).reduce((t, i) => t + i.total, 0) }))
    .sort((a, b) => new Date(b.c.carrinhoAtualizado) - new Date(a.c.carrinhoAtualizado));
}
function enviarSacolaWhatsApp(c, itens) {
  const link = `${location.origin}${location.pathname.replace(/pages\/.*/, "pages/carrinho.html")}?sacola=${c.id}`;
  const texto = `Olá, ${c.nome.split(" ")[0]}! Separei sua sacola: ${itens.map(i => i.produto ? i.produto.nome : i.nome).join(", ")}. Finalize aqui: ${link}`;
  registrarAuditoria("envio de sacola", c.id);
  adicionarEventoJornada({ clienteId: c.id, canal: "whatsapp", lojaId: getSessao().lojaId, tipo: "sacola", descricao: `${getSessao().nome} enviou a sacola pelo WhatsApp.`, detalhes: itens.map(i => i.produto ? i.produto.nome : i.nome).join(", ") });
  adicionarNotificacao(c.id, `${getSessao().nome.split(" ")[0]} separou uma sacola para você. Finalize quando quiser!`, "carrinho.html");
  abrirModal({ titulo: "Enviar sacola pelo WhatsApp", html: `<p>Mensagem para <strong>${escapeHTML(c.nome)}</strong> (${mascararTelefone(c.telefone)}):</p><blockquote class="citacao">${escapeHTML(texto)}</blockquote><p class="nota-demo">Integração com WhatsApp apenas simulada — nenhuma mensagem é enviada.</p>`, acoes: [{ texto: "Fechar" }, { texto: "Abrir WhatsApp (demo)", classe: "btn-whatsapp", acao: f => { window.open("https://wa.me/?text=" + encodeURIComponent(texto), "_blank", "noopener"); f(); } }] });
  toast("Sacola enviada e registrada na jornada da cliente.");
}

/* ---------- Dashboard ---------- */
function dashAtendente(s) {
  const secao = param("secao");
  if (secao === "carrinhos") return secaoCarrinhos(s);
  if (secao === "notificacoes") return secaoNotificacoes(s);
  if (secao === "perfil") return secaoPerfilAtendente(s);
  const a = getAtendentePorId(s.id) || { meta: 0 };
  const inicioMes = new Date(); inicioMes.setDate(1); inicioMes.setHours(0, 0, 0, 0);
  const vendas = getPedidos({ atendenteId: s.id });
  const doMes = vendas.filter(p => new Date(p.data) >= new Date(Date.now() - 30 * 864e5));
  const totalMes = doMes.reduce((t, p) => t + p.total, 0) + 8200; // base fictícia de vendas anteriores do mês
  const ticket = doMes.length ? doMes.reduce((t, p) => t + p.total, 0) / doMes.length : 0;
  const hoje = new Date().toISOString().slice(0, 10);
  const atendHoje = getAtendimentos({ atendenteId: s.id }).filter(x => x.data.slice(0, 10) === hoje);
  const agHoje = getAgenda({ lojaId: s.lojaId }).filter(x => x.data === hoje && x.status === "agendada");
  const abandonados = carrinhosAbandonados(s.lojaId);
  const ultimas = getAtendimentos({ atendenteId: s.id }).slice(0, 5);
  const pct = a.meta ? Math.min(100, Math.round((totalMes / a.meta) * 100)) : 0;
  conteudo().innerHTML = `
    <p class="saudacao">Olá, <strong>${escapeHTML(s.nome.split(" ")[0])}</strong>! ${escapeHTML(getLojaPorId(s.lojaId).nome)} • ${new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</p>
    <div class="atalhos">
      <a class="atalho" href="atendimento.html"><i data-lucide="plus-circle"></i>Nova venda/atendimento</a>
      <a class="atalho" href="buscar-cliente.html"><i data-lucide="search"></i>Buscar cliente</a>
      <a class="atalho" href="agenda.html?novo=1"><i data-lucide="calendar-plus"></i>Agendar consultoria</a>
      <a class="atalho" href="estoque.html"><i data-lucide="boxes"></i>Consultar estoque</a>
    </div>
    <div class="kpis">
      <div class="kpi kpi--meta"><i data-lucide="target"></i><span><strong>${moeda(totalMes)}</strong>Vendas no mês • meta ${moeda(a.meta)}</span><div class="progresso"><span style="width:${pct}%"></span></div><small>${pct}% da meta</small></div>
      <div class="kpi"><i data-lucide="receipt"></i><span><strong>${moeda(ticket)}</strong>Ticket médio</span></div>
      <div class="kpi"><i data-lucide="users"></i><span><strong>${atendHoje.length}</strong>Clientes atendidas hoje</span></div>
      <a class="kpi" href="atendente.html?secao=carrinhos"><i data-lucide="shopping-cart"></i><span><strong>${abandonados.length}</strong>Carrinhos abandonados</span></a>
    </div>
    <div class="grade-painel">
      <section class="card"><div class="card__topo"><h2 class="h3"><i data-lucide="calendar-days"></i> Consultorias e retiradas de hoje</h2><a class="ver-todos" href="agenda.html">Agenda</a></div>
        ${agHoje.length ? `<ul class="lista-agenda">${agHoje.map(x => `<li><span class="lista-agenda__hora">${x.hora}</span><span><strong>${escapeHTML(nomeCliente(x.clienteId, x))}</strong><small>${x.tipo === "retirada" ? "Retirada" : "Consultoria"} • ${escapeHTML(x.interesse)}</small></span>${x.clienteId ? `<a class="btn btn-contorno btn-sm" href="ficha-cliente.html?id=${x.clienteId}">Ficha</a>` : ""}</li>`).join("")}</ul>` : `<p class="texto-suave">Nenhum compromisso para hoje.</p>`}</section>
      <section class="card"><div class="card__topo"><h2 class="h3"><i data-lucide="bell"></i> Notificações</h2></div>
        <ul class="lista-notif">${getNotificacoes(s.id).slice(0, 5).map(n => `<li class="${n.lida ? "" : "nao-lida"}"><a href="${n.link || "#"}"><i data-lucide="bell-ring"></i><span>${escapeHTML(n.texto)}<small>${dataHoraBR(n.data)}</small></span></a></li>`).join("") || `<li class="texto-suave">Sem notificações.</li>`}</ul></section>
    </div>
    <section class="card"><div class="card__topo"><h2 class="h3"><i data-lucide="shopping-cart"></i> Carrinhos abandonados da sua loja</h2><a class="ver-todos" href="atendente.html?secao=carrinhos">Ver todos</a></div>${tabelaCarrinhos(abandonados.slice(0, 3))}</section>
    <section class="card"><div class="card__topo"><h2 class="h3"><i data-lucide="history"></i> Últimas clientes atendidas</h2><a class="ver-todos" href="atendimento.html?tab=lista">Ver atendimentos</a></div>
      <div class="tabela-wrap"><table class="tabela"><thead><tr><th>Cliente</th><th>Canal</th><th>Data</th><th>Valor</th><th>Status</th><th></th></tr></thead><tbody>${ultimas.map(x => `<tr><td>${escapeHTML(nomeCliente(x.clienteId))}</td><td><span class="badge"><i data-lucide="${ICONE_CANAL[x.canal]}"></i>${ROTULO_CANAL[x.canal]}</span></td><td>${dataBR(x.data)}</td><td>${moeda(x.total)}</td><td>${badgeStatusAtend(x.status)}</td><td><a class="btn btn-contorno btn-sm" href="ficha-cliente.html?id=${x.clienteId}">Abrir ficha</a></td></tr>`).join("") || `<tr><td colspan="6">Nenhum atendimento ainda.</td></tr>`}</tbody></table></div></section>`;
  ligarCarrinhos();
}
const STATUS_ATEND = { novo: ["Novo contato", "info"], "em-atendimento": ["Em atendimento", "aviso"], "amostra-enviada": ["Amostra enviada", "rose"], "sacola-enviada": ["Sacola enviada", "dourado"], concluido: ["Venda concluída", "ok"], "nao-convertido": ["Não convertido", "erro"], rascunho: ["Rascunho", ""] };
function badgeStatusAtend(st) { const [t, c] = STATUS_ATEND[st] || [st, ""]; return `<span class="badge badge--${c}">${t}</span>`; }

function tabelaCarrinhos(lista) {
  if (!lista.length) return `<p class="texto-suave">Nenhum carrinho abandonado no momento.</p>`;
  return `<div class="tabela-wrap"><table class="tabela"><thead><tr><th>Cliente</th><th>Itens</th><th>Valor</th><th>Abandonado em</th><th><span class="sr-only">Ações</span></th></tr></thead><tbody>${lista.map(x => `<tr><td><strong>${escapeHTML(x.c.nome)}</strong><br><small class="texto-suave">${mascararTelefone(x.c.telefone)}</small></td><td><span class="mini-imgs">${x.itens.map(i => `<img src="${imagemProduto(i.produto)}" alt="${escapeHTML(i.produto.nome)}" title="${escapeHTML(i.produto.nome)}">`).join("")}</span></td><td>${moeda(x.total)}</td><td>${dataHoraBR(x.c.carrinhoAtualizado)}</td><td><div class="acoes"><a class="btn btn-contorno btn-sm" href="ficha-cliente.html?id=${x.c.id}">Ficha</a><button class="btn btn-whatsapp btn-sm" data-enviar-sacola="${x.c.id}"><i data-lucide="message-circle"></i> Recuperar</button></div></td></tr>`).join("")}</tbody></table></div>`;
}
function ligarCarrinhos() {
  conteudo().querySelectorAll("[data-enviar-sacola]").forEach(b => b.addEventListener("click", () => { const c = getClientePorId(b.dataset.enviarSacola); enviarSacolaWhatsApp(c, itensDetalhados(c.carrinho)); }));
}
function secaoCarrinhos(s) {
  definirTituloPainel("Carrinhos abandonados");
  const lista = carrinhosAbandonados(lojaDaSessao(s));
  conteudo().innerHTML = `<p class="texto-suave">Sacolas com itens paradas há mais de 1 hora, de clientes ${s.perfil === "atendente" ? "da sua loja" : "de todas as lojas"}. Total em aberto: <strong>${moeda(lista.reduce((t, x) => t + x.total, 0))}</strong>.</p><section class="card">${tabelaCarrinhos(lista)}</section>`;
  ligarCarrinhos();
}
function secaoNotificacoes(s) {
  definirTituloPainel("Notificações");
  const l = getNotificacoes(s.id);
  conteudo().innerHTML = `<section class="card"><div class="card__topo"><p class="mb-0">${l.filter(n => !n.lida).length} não lidas</p><button class="btn btn-contorno btn-sm" id="ler-todas">Marcar todas como lidas</button></div><ul class="lista-notif">${l.map(n => `<li class="${n.lida ? "" : "nao-lida"}"><a href="${n.link || "#"}"><i data-lucide="bell-ring"></i><span>${escapeHTML(n.texto)}<small>${dataHoraBR(n.data)}</small></span></a></li>`).join("") || `<li class="texto-suave">Sem notificações.</li>`}</ul></section>`;
  document.getElementById("ler-todas").addEventListener("click", () => { marcarNotificacoesLidas(s.id); secaoNotificacoes(s); icones(); });
}
function secaoPerfilAtendente(s) {
  definirTituloPainel("Meu perfil");
  const a = getAtendentePorId(s.id);
  conteudo().innerHTML = `<section class="card perfil-equipe"><span class="avatar avatar--lg">${iniciais(a.nome)}</span><div><h2>${escapeHTML(a.nome)}</h2><p class="texto-suave">Consultora de beleza • ${escapeHTML(getLojaPorId(a.lojaId).nome)} • desde ${dataBR(a.desde)}</p>
    <dl class="ficha ficha--2"><div><dt>E-mail</dt><dd>${escapeHTML(a.email)}</dd></div><div><dt>Telefone</dt><dd>${escapeHTML(a.telefone)}</dd></div><div><dt>CPF</dt><dd>${mascararCPF(a.cpf)}</dd></div><div><dt>Meta mensal</dt><dd>${moeda(a.meta)}</dd></div></dl>
    <h3 class="mt-1">Permissões</h3><ul class="regras"><li><i data-lucide="check"></i> Consultar e atender clientes da ${escapeHTML(getLojaPorId(a.lojaId).nome)}</li><li><i data-lucide="check"></i> Registrar vendas e atendimentos</li><li><i data-lucide="check"></i> Consultar estoque e reservar produtos</li><li><i data-lucide="x"></i> Editar produtos, cupons e atendentes</li></ul>
    <form id="f-senha" class="mt-1"><h3>Alterar senha</h3><div class="campos-2"><div class="campo"><label for="ns">Nova senha</label><input id="ns" type="password" minlength="6"></div><div class="campo"><label for="ns2">Confirmar</label><input id="ns2" type="password"></div></div><button class="btn btn-primario btn-sm">Salvar</button><p class="nota-demo">Demonstrativo.</p></form></div></section>`;
  document.getElementById("f-senha").addEventListener("submit", e => { e.preventDefault(); const n = document.getElementById("ns").value; if (n.length < 6) return toast("A senha deve ter pelo menos 6 caracteres.", "erro"); if (n !== document.getElementById("ns2").value) return toast("As senhas não conferem.", "erro"); a.senha = n; salvarAtendente(a); e.target.reset(); toast("Senha alterada."); });
}

/* ---------- Buscar cliente ---------- */
function paginaBuscarCliente(s) {
  const loja = lojaDaSessao(s);
  conteudo().innerHTML = `
    <section class="card"><form id="f-busca" class="busca-cliente" role="search">
      <div class="campo"><label for="termo">CPF, nome ou telefone</label><input id="termo" placeholder="Ex.: 390.533.447-xx, Maria ou (00) 98888-1001" value="${escapeHTML(param("q") || "")}" autocomplete="off"></div>
      <button class="btn btn-primario"><i data-lucide="search"></i> Buscar cliente</button></form>
      <p class="texto-suave">${loja ? `Permissão: você vê apenas clientes vinculadas à <strong>${escapeHTML(getLojaPorId(loja).nome)}</strong>. Cada ficha aberta é registrada na auditoria.` : "Administração: visão de todas as lojas. Cada ficha aberta é registrada na auditoria."}</p>
      <p class="nota-demo">Dica: busque por “Maria”, “Ana” ou parte do telefone “1001”.</p></section>
    <section class="card" id="resultados"></section>
    <section class="card"><h2 class="h3"><i data-lucide="user-plus"></i> Cadastro rápido</h2><form id="f-rapido" novalidate><div class="campos-3"><div class="campo"><label for="r-nome">Nome</label><input id="r-nome"></div><div class="campo"><label for="r-cpf">CPF</label><input id="r-cpf" inputmode="numeric"></div><div class="campo"><label for="r-tel">Telefone</label><input id="r-tel" inputmode="tel"></div></div><label class="check"><input type="checkbox" id="r-lgpd"> <span>Cliente autorizou o cadastro e o contato (LGPD)</span></label><button class="btn btn-contorno btn-sm">Cadastrar cliente</button></form></section>`;
  const desenhar = termo => {
    const lista = buscarClientes(termo, loja);
    const ult = c => getPedidos({ clienteId: c.id })[0];
    document.getElementById("resultados").innerHTML = `<h2 class="h3">${lista.length} cliente(s) ${termo ? `para “${escapeHTML(termo)}”` : ""}</h2>` + (lista.length ? `<div class="tabela-wrap"><table class="tabela"><thead><tr><th>Nome</th><th>CPF</th><th>Telefone</th><th>Última compra</th><th>Interesse</th><th>Nível</th><th>Loja de origem</th><th></th></tr></thead><tbody>${lista.map(c => { const u = ult(c); const fav = getProdutoPorId(c.favoritos[0] || (c.carrinho[0] || {}).produtoId); return `<tr><td><strong>${escapeHTML(c.nome)}</strong></td><td>${mascararCPF(c.cpf)}</td><td>${mascararTelefone(c.telefone)}</td><td>${u ? `${dataBR(u.data)} • ${moeda(u.total)}` : "—"}</td><td>${fav ? escapeHTML(fav.nome) : "—"}</td><td><span class="badge badge--dourado">${nivelFidelidade(c.pontosTotais).atual.nome}</span></td><td>${c.lojaOrigem === "site" ? "Site" : escapeHTML((getLojaPorId(c.lojaOrigem) || {}).nome || "—")}</td><td><a class="btn btn-primario btn-sm" href="ficha-cliente.html?id=${c.id}">Abrir ficha</a></td></tr>`; }).join("")}</tbody></table></div>` : estadoVazio("user-search", "Nenhuma cliente encontrada", loja ? "Verifique os dados ou se a cliente pertence à sua loja. Você pode fazer um cadastro rápido abaixo." : "Verifique os dados digitados."));
    icones(); tabelasResponsivas();
  };
  document.getElementById("f-busca").addEventListener("submit", e => { e.preventDefault(); const t = document.getElementById("termo").value.trim(); history.replaceState(null, "", "?q=" + encodeURIComponent(t)); desenhar(t); });
  mascaraCPF(document.getElementById("r-cpf")); mascaraTelefone(document.getElementById("r-tel"));
  document.getElementById("f-rapido").addEventListener("submit", e => {
    e.preventDefault(); const f = e.target; limparErros(f);
    const n = document.getElementById("r-nome"), cp = document.getElementById("r-cpf"), t = document.getElementById("r-tel"), l = document.getElementById("r-lgpd");
    let ok = true;
    if (n.value.trim().length < 3) { erroCampo(n, "Informe o nome."); ok = false; }
    if (!validarCPF(cp.value)) { erroCampo(cp, "CPF inválido."); ok = false; } else if (getClientes().some(c => c.cpf === cp.value.replace(/\D/g, ""))) { erroCampo(cp, "CPF já cadastrado — use a busca."); ok = false; }
    if (t.value.replace(/\D/g, "").length < 10) { erroCampo(t, "Telefone inválido."); ok = false; }
    if (!l.checked) { erroCampo(l, "É necessário o consentimento da cliente."); ok = false; }
    if (!ok) return;
    const c = salvarCliente({ id: uid("c"), nome: n.value.trim(), email: "sem-email-" + Date.now() + "@exemplo.com", senha: Math.random().toString(36).slice(2, 10), cpf: cp.value.replace(/\D/g, ""), telefone: t.value, nascimento: "", lojaOrigem: s.lojaId || "l1", pontos: 0, pontosTotais: 0, favoritos: [], carrinho: [], perfilOlfativo: { familias: [], notas: [], intensidade: "", quiz: null }, tipoPele: "", buscas: [], contato: { whatsapp: true, email: false, sms: false }, consentimentos: { marketing: false, cookies: false, termos: true }, enderecos: [], observacoes: "", cadastro: new Date().toISOString() });
    adicionarEventoJornada({ clienteId: c.id, canal: "loja", lojaId: s.lojaId, tipo: "cadastro", descricao: `Cadastro rápido feito por ${s.nome}.` });
    registrarAuditoria("edição", c.id);
    toast("Cliente cadastrada!"); location.href = "ficha-cliente.html?id=" + c.id;
  });
  desenhar(param("q") || "");
}

/* ---------- Ficha da cliente ---------- */
const ICONE_EVENTO = { visita: "eye", quiz: "wand-sparkles", amostra: "sparkles", consultoria: "calendar-heart", favorito: "heart", carrinho: "shopping-cart", venda: "badge-check", sacola: "send", cadastro: "user-plus", reposicao: "refresh-ccw", atendimento: "clipboard-list" };
function paginaFicha(s) {
  const c = getClientePorId(param("id"));
  if (!c) { conteudo().innerHTML = `<div class="card">${estadoVazio("user-x", "Cliente não encontrada", "Volte à busca e tente novamente.", `<a class="btn btn-primario" href="buscar-cliente.html">Buscar cliente</a>`)}</div>`; return; }
  const loja = lojaDaSessao(s);
  if (loja && !buscarClientes("", loja).some(x => x.id === c.id)) {
    conteudo().innerHTML = `<div class="card">${estadoVazio("lock", "Acesso restrito", "Esta cliente não está vinculada à sua loja. Pela política de permissões, apenas a loja de origem ou a administração pode abrir a ficha.", `<a class="btn btn-primario" href="buscar-cliente.html">Voltar à busca</a>`)}</div>`; return;
  }
  registrarAuditoria("visualização", c.id);
  definirTituloPainel("Ficha da cliente");
  const pedidos = getPedidos({ clienteId: c.id });
  const nivel = nivelFidelidade(c.pontosTotais);
  const ags = getAgenda({ clienteId: c.id });
  const eventos = getEventos(c.id);
  const car = itensDetalhados(c.carrinho);
  const po = c.perfilOlfativo;
  conteudo().innerHTML = `
    <a class="link-btn" href="buscar-cliente.html"><i data-lucide="arrow-left"></i> Voltar à busca</a>
    <section class="card ficha-topo">
      <span class="avatar avatar--lg">${iniciais(c.nome)}</span>
      <div class="ficha-topo__dados"><h2>${escapeHTML(c.nome)}</h2>
        <p class="texto-suave">CPF ${mascararCPF(c.cpf)} • ${mascararTelefone(c.telefone)} • ${mascararEmail(c.email)}</p>
        <div class="linha-flex"><span class="badge badge--dourado"><i data-lucide="crown"></i> ${nivel.atual.nome} • ${c.pontos} pts</span><span class="badge">Origem: ${c.lojaOrigem === "site" ? "Site" : escapeHTML((getLojaPorId(c.lojaOrigem) || {}).nome)}</span><span class="badge">Cliente desde ${dataBR(c.cadastro)}</span>${c.nascimento ? `<span class="badge badge--rose"><i data-lucide="cake"></i> ${dataBR(c.nascimento).slice(0, 5)}</span>` : ""}</div></div>
      <div class="ficha-topo__acoes"><a class="btn btn-primario btn-sm" href="atendimento.html?cliente=${c.id}"><i data-lucide="plus"></i> Novo atendimento</a><a class="btn btn-contorno btn-sm" href="agenda.html?novo=1&cliente=${c.id}"><i data-lucide="calendar-plus"></i> Agendar</a>${car.length ? `<button class="btn btn-whatsapp btn-sm" id="enviar-sacola"><i data-lucide="message-circle"></i> Enviar sacola</button>` : ""}</div>
    </section>
    <div class="ficha-grade">
      <div class="ficha-col">
        <section class="card"><h3 class="h3"><i data-lucide="contact"></i> Contato e preferências</h3>
          <dl class="ficha"><div><dt>Prefere contato por</dt><dd>${Object.entries(c.contato).filter(([, v]) => v).map(([k]) => ({ whatsapp: "WhatsApp", email: "E-mail", sms: "SMS" }[k])).join(", ") || "—"}</dd></div>
          <div><dt>Marketing</dt><dd>${c.consentimentos.marketing ? '<span class="badge badge--ok">Autorizado</span>' : '<span class="badge badge--erro">Não autorizado</span>'}</dd></div>
          <div><dt>Tipo de pele</dt><dd>${escapeHTML(c.tipoPele || "—")}</dd></div></dl>
          ${c.observacoes ? `<div class="dado-sensivel mt-1"><strong><i data-lucide="shield-alert"></i> Observações (podem conter dados sensíveis)</strong><p class="mb-0">${escapeHTML(c.observacoes)}</p><small>Visível apenas para atendentes e administração. Dados fictícios no protótipo.</small></div>` : ""}
          <form id="f-obs" class="mt-1"><label for="nova-obs" class="rotulo-campo">Adicionar observação</label><div class="campo-acao"><input id="nova-obs" placeholder="Ex.: prefere notas doces"><button class="btn btn-contorno btn-sm">Salvar</button></div></form>
        </section>
        <section class="card"><h3 class="h3"><i data-lucide="sparkles"></i> Perfil olfativo</h3>
          <p>Quiz: <strong>${escapeHTML(po.quiz || "não realizado")}</strong> • Intensidade: ${escapeHTML(po.intensidade || "—")}</p>
          <div class="linha-flex">${po.familias.map(f => `<span class="chip">${escapeHTML(f)}</span>`).join("")}${po.notas.map(n => `<span class="chip chip--nota">${escapeHTML(n)}</span>`).join("") || (po.familias.length ? "" : '<span class="texto-suave">Sem preferências registradas.</span>')}</div>
          <p class="mt-1 rotulo-campo">Buscas recentes</p><div class="linha-flex">${c.buscas.map(b => `<span class="chip">${escapeHTML(b)}</span>`).join("") || '<span class="texto-suave">—</span>'}</div>
        </section>
        <section class="card"><h3 class="h3"><i data-lucide="heart"></i> Favoritos (${c.favoritos.length})</h3><div class="lista-mini">${c.favoritos.map(getProdutoPorId).filter(Boolean).map(p => cardMini(p, `<small class="texto-suave">${estoqueTotal(p, s.lojaId || "l1")} na loja</small>`)).join("") || '<p class="texto-suave">Nenhum favorito.</p>'}</div></section>
        <section class="card"><h3 class="h3"><i data-lucide="shopping-cart"></i> Sacola atual ${car.length && c.carrinhoAtualizado ? `<span class="badge badge--aviso">parada desde ${dataBR(c.carrinhoAtualizado)}</span>` : ""}</h3><div class="lista-mini">${car.map(i => cardMini(i.produto, `<small class="texto-suave">${i.qtd}x • ${escapeHTML(i.variacao.rotulo)}</small>`)).join("") || '<p class="texto-suave">Sacola vazia.</p>'}</div>${car.length ? `<p class="mt-1"><strong>Total: ${moeda(car.reduce((t, i) => t + i.total, 0))}</strong></p>` : ""}</section>
        <section class="card"><h3 class="h3"><i data-lucide="gem"></i> Pontos e cupons</h3><p>${c.pontos} pontos disponíveis (${moeda(c.pontos * CONFIG.VALOR_PONTO)})</p><div class="progresso progresso--dourado"><span style="width:${nivel.progresso}%"></span></div><small class="texto-suave">${nivel.proximo ? `${nivel.proximo.min - c.pontosTotais} pts para ${nivel.proximo.nome}` : "Nível máximo"}</small>
          <p class="mt-1">Cupons sugeridos: ${getCupons().filter(x => validarCupom(x.codigo, 99999).ok).slice(0, 3).map(x => `<span class="chip">${x.codigo}</span>`).join(" ")}</p></section>
      </div>
      <div class="ficha-col">
        <section class="card"><h3 class="h3"><i data-lucide="route"></i> Linha do tempo da jornada</h3>
          <div class="filtro-canais" role="group" aria-label="Filtrar por canal"><button class="chip ativo" data-canal="">Todos</button>${Object.entries(ROTULO_CANAL).filter(([k]) => k !== "telefone").map(([k, v]) => `<button class="chip" data-canal="${k}"><i data-lucide="${ICONE_CANAL[k]}"></i>${v}</button>`).join("")}</div>
          <ol class="jornada-lista" id="jornada-lista">${eventos.map(ev => `<li data-canal-ev="${ev.canal}"><button class="jornada-evento" data-ev="${ev.id}"><span class="jornada-evento__icone jornada-evento__icone--${ev.canal}"><i data-lucide="${ICONE_EVENTO[ev.tipo] || "circle"}"></i></span><span class="jornada-evento__txt"><small>${dataHoraBR(ev.data)} — <strong>${ROTULO_CANAL[ev.canal]}${ev.lojaId ? " • " + escapeHTML((getLojaPorId(ev.lojaId) || {}).nome || "") : ""}</strong></small>${escapeHTML(ev.descricao)}</span><i data-lucide="chevron-right"></i></button></li>`).join("") || '<li class="texto-suave">Sem registros.</li>'}</ol></section>
        <section class="card"><h3 class="h3"><i data-lucide="receipt"></i> Histórico de compras</h3>
          ${pedidos.length ? `<ul class="historico">${pedidos.map(p => `<li><div class="linha-flex espaco-entre"><span><strong>#${p.numero}</strong> • ${dataBR(p.data)} • <span class="badge"><i data-lucide="${ICONE_CANAL[p.canal]}"></i>${ROTULO_CANAL[p.canal]}</span></span><strong>${moeda(p.total)}</strong></div><ul>${p.itens.map(i => `<li><span>${i.qtd}x ${escapeHTML(i.nome)}</span><button class="link-btn" data-repor="${i.produtoId}">Sugerir reposição</button></li>`).join("")}</ul></li>`).join("")}</ul>` : '<p class="texto-suave">Nenhuma compra registrada.</p>'}</section>
        <section class="card"><h3 class="h3"><i data-lucide="calendar-heart"></i> Amostras e consultorias</h3>
          <ul class="lista-agenda">${ags.map(a => `<li><span class="lista-agenda__hora">${dataBR(a.data).slice(0, 5)}</span><span><strong>${a.tipo === "amostra" ? "Amostras: " + (a.produtos || []).map(id => escapeHTML((getProdutoPorId(id) || {}).nome)).join(", ") : (a.tipo === "retirada" ? "Retirada: " : "Consultoria: ") + escapeHTML(a.interesse)}</strong><small>${escapeHTML(getLojaPorId(a.lojaId).nome)}${a.atendenteId ? " • " + escapeHTML(getAtendentePorId(a.atendenteId).nome) : ""}</small></span><span class="badge badge--${ROTULO_STATUS_AG_AT[a.status][1]}">${ROTULO_STATUS_AG_AT[a.status][0]}</span></li>`).join("") || '<li class="texto-suave">Nada registrado.</li>'}</ul></section>
      </div>
    </div>`;
  icones();
  const lista = document.getElementById("jornada-lista");
  conteudo().querySelectorAll("[data-canal]").forEach(b => b.addEventListener("click", () => {
    conteudo().querySelectorAll("[data-canal]").forEach(x => x.classList.toggle("ativo", x === b));
    lista.querySelectorAll("[data-canal-ev]").forEach(li => (li.hidden = b.dataset.canal && li.dataset.canalEv !== b.dataset.canal));
  }));
  lista.addEventListener("click", e => {
    const b = e.target.closest("[data-ev]"); if (!b) return;
    const ev = eventos.find(x => x.id === b.dataset.ev);
    abrirModal({ titulo: "Detalhes do registro", html: `<dl class="ficha"><div><dt>Data</dt><dd>${dataHoraBR(ev.data)}</dd></div><div><dt>Canal</dt><dd>${ROTULO_CANAL[ev.canal]}</dd></div><div><dt>Loja</dt><dd>${ev.lojaId ? escapeHTML(getLojaPorId(ev.lojaId).nome) : "—"}</dd></div><div><dt>Tipo</dt><dd>${escapeHTML(ev.tipo)}</dd></div><div><dt>Registro</dt><dd>${escapeHTML(ev.descricao)}</dd></div>${ev.detalhes ? `<div><dt>Detalhes</dt><dd>${escapeHTML(ev.detalhes)}</dd></div>` : ""}</dl>` });
  });
  const es = document.getElementById("enviar-sacola"); if (es) es.addEventListener("click", () => enviarSacolaWhatsApp(c, car));
  document.getElementById("f-obs").addEventListener("submit", e => {
    e.preventDefault(); const v = document.getElementById("nova-obs").value.trim(); if (!v) return;
    c.observacoes = (c.observacoes ? c.observacoes + " " : "") + `[${dataBR(new Date().toISOString())} • ${s.nome.split(" ")[0]}] ${v}`;
    salvarCliente(c); registrarAuditoria("edição", c.id); toast("Observação registrada."); paginaFicha(s); icones();
  });
  conteudo().querySelectorAll("[data-repor]").forEach(b => b.addEventListener("click", () => {
    const p = getProdutoPorId(b.dataset.repor);
    adicionarNotificacao(c.id, `${s.nome.split(" ")[0]} lembrou: está na hora de repor o ${p.nome}?`, "produto.html?id=" + p.id);
    adicionarEventoJornada({ clienteId: c.id, canal: "whatsapp", lojaId: s.lojaId, tipo: "reposicao", descricao: `Sugestão de reposição enviada: ${p.nome}.` });
    toast("Sugestão de reposição enviada à cliente (simulado).");
  }));
}
const ROTULO_STATUS_AG_AT = { agendada: ["Agendada", "info"], realizada: ["Realizada", "ok"], cancelada: ["Cancelada", "erro"], solicitada: ["Solicitada", "aviso"], enviada: ["Enviada", "ok"] };

/* ---------- Agenda semanal/diária ---------- */
function paginaAgenda(s) {
  const tab = param("tab") === "retiradas" ? "retirada" : "";
  if (tab) definirTituloPainel("Retiradas na loja");
  let ref = new Date(); ref.setHours(12, 0, 0, 0);
  let modo = "semana";
  const lojaFiltro = () => document.getElementById("ag-loja") ? document.getElementById("ag-loja").value : s.lojaId;
  conteudo().innerHTML = `
    <div class="agenda-barra card">
      <div class="linha-flex"><button class="seta" id="ag-ant" aria-label="Período anterior"><i data-lucide="chevron-left"></i></button><strong id="ag-periodo"></strong><button class="seta" id="ag-prox" aria-label="Próximo período"><i data-lucide="chevron-right"></i></button><button class="btn btn-claro btn-sm" id="ag-hoje">Hoje</button></div>
      <div class="linha-flex">
        ${s.perfil === "administrador" ? `<label class="sr-only" for="ag-loja">Loja</label><select id="ag-loja" class="input input--sm">${getLojas(true).map(l => `<option value="${l.id}">${escapeHTML(l.nome)}</option>`).join("")}</select>` : ""}
        <div class="alternar-vista" role="group" aria-label="Visualização"><button class="btn btn-sm btn-contorno" data-modo="dia">Dia</button><button class="btn btn-sm btn-contorno" data-modo="semana">Semana</button></div>
        <label class="sr-only" for="ag-tipo">Tipo</label><select id="ag-tipo" class="input input--sm"><option value="">Consultorias e retiradas</option><option value="consultoria" ${tab ? "" : ""}>Consultorias</option><option value="retirada" ${tab ? "selected" : ""}>Retiradas</option></select>
        <button class="btn btn-primario btn-sm" id="ag-novo"><i data-lucide="plus"></i> Novo agendamento</button>
      </div>
    </div>
    <div id="agenda-grade"></div>`;
  const desenhar = () => {
    const tipo = document.getElementById("ag-tipo").value;
    const dias = [];
    if (modo === "dia") dias.push(new Date(ref));
    else { const ini = new Date(ref); ini.setDate(ref.getDate() - ((ref.getDay() + 6) % 7)); for (let i = 0; i < 7; i++) { const d = new Date(ini); d.setDate(ini.getDate() + i); dias.push(d); } }
    const iso = d => d.toISOString().slice(0, 10);
    document.getElementById("ag-periodo").textContent = modo === "dia" ? ref.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" }) : `${dias[0].toLocaleDateString("pt-BR")} – ${dias[6].toLocaleDateString("pt-BR")}`;
    document.querySelectorAll("[data-modo]").forEach(b => b.classList.toggle("ativo", b.dataset.modo === modo));
    const ags = getAgenda({ lojaId: lojaFiltro() }).filter(a => a.tipo !== "amostra" && (!tipo || a.tipo === tipo));
    const hoje = iso(new Date());
    document.getElementById("agenda-grade").innerHTML = `<div class="agenda agenda--${modo}">${dias.map(d => {
      const doDia = ags.filter(a => a.data === iso(d));
      return `<div class="agenda__dia${iso(d) === hoje ? " hoje" : ""}"><h3>${d.toLocaleDateString("pt-BR", { weekday: "short" })} <span>${d.getDate()}</span></h3>
        ${doDia.map(a => `<button class="agenda__item agenda__item--${a.tipo} agenda__item--${a.status}" data-ag="${a.id}"><strong>${a.hora}</strong> ${escapeHTML(nomeCliente(a.clienteId, a))}<small>${a.tipo === "retirada" ? "Retirada" : "Consultoria"} • ${escapeHTML(a.interesse)}</small>${a.status !== "agendada" ? `<span class="badge badge--${ROTULO_STATUS_AG_AT[a.status][1]}">${ROTULO_STATUS_AG_AT[a.status][0]}</span>` : ""}</button>`).join("") || `<p class="agenda__vazio">Livre</p>`}</div>`;
    }).join("")}</div>`;
    icones();
  };
  const mover = d => { ref.setDate(ref.getDate() + d * (modo === "dia" ? 1 : 7)); desenhar(); };
  document.getElementById("ag-ant").addEventListener("click", () => mover(-1));
  document.getElementById("ag-prox").addEventListener("click", () => mover(1));
  document.getElementById("ag-hoje").addEventListener("click", () => { ref = new Date(); ref.setHours(12); desenhar(); });
  document.querySelectorAll("[data-modo]").forEach(b => b.addEventListener("click", () => { modo = b.dataset.modo; desenhar(); }));
  document.getElementById("ag-tipo").addEventListener("change", desenhar);
  const sl = document.getElementById("ag-loja"); if (sl) sl.addEventListener("change", desenhar);
  document.getElementById("ag-novo").addEventListener("click", () => formAgendamento(s, null, desenhar, lojaFiltro()));
  document.getElementById("agenda-grade").addEventListener("click", e => {
    const b = e.target.closest("[data-ag]"); if (!b) return;
    const a = getAgenda().find(x => x.id === b.dataset.ag);
    abrirModal({ titulo: a.tipo === "retirada" ? "Retirada na loja" : "Consultoria",
      html: `<dl class="ficha"><div><dt>Cliente</dt><dd>${escapeHTML(nomeCliente(a.clienteId, a))}</dd></div><div><dt>Data</dt><dd>${dataBR(a.data)} às ${a.hora}</dd></div><div><dt>Interesse</dt><dd>${escapeHTML(a.interesse)}</dd></div><div><dt>Consultora</dt><dd>${a.atendenteId ? escapeHTML(getAtendentePorId(a.atendenteId).nome) : "—"}</dd></div><div><dt>Status</dt><dd>${ROTULO_STATUS_AG_AT[a.status][0]}</dd></div>${a.obs ? `<div><dt>Observação</dt><dd>${escapeHTML(a.obs)}</dd></div>` : ""}</dl>${a.clienteId ? `<a class="btn btn-contorno btn-sm mt-1" href="ficha-cliente.html?id=${a.clienteId}">Abrir ficha</a>` : ""}`,
      acoes: a.status === "agendada" ? [
        { texto: "Cancelar", classe: "btn-claro", acao: async f => { f(); if (await confirmar("Cancelar agendamento", "Deseja cancelar este agendamento?", "Cancelar agendamento", true)) { a.status = "cancelada"; salvarAgendamento(a); toast("Agendamento cancelado.", "info"); desenhar(); } } },
        { texto: "Reagendar", classe: "btn-contorno", acao: f => { f(); formAgendamento(s, a, desenhar); } },
        { texto: a.tipo === "retirada" ? "Marcar como retirado" : "Marcar como realizada", classe: "btn-primario", acao: f => {
          a.status = "realizada"; salvarAgendamento(a);
          if (a.clienteId) adicionarEventoJornada({ clienteId: a.clienteId, canal: "loja", lojaId: a.lojaId, tipo: a.tipo === "retirada" ? "venda" : "consultoria", descricao: a.tipo === "retirada" ? `Retirou ${a.interesse} na loja.` : `Consultoria (${a.interesse}) realizada com ${s.nome}.` });
          if (a.tipo === "retirada" && /#(\d+)/.test(a.interesse)) { const p = getPedidoPorNumero(a.interesse.match(/#(\d+)/)[1]); if (p) { p.status = "entregue"; p.historico.push({ etapa: "entregue", data: new Date().toISOString(), responsavel: s.nome }); salvarPedido(p); } }
          f(); toast("Status atualizado!"); desenhar();
        } }] : [{ texto: "Fechar" }]
    });
  });
  desenhar();
  if (param("novo")) formAgendamento(s, null, desenhar, lojaFiltro(), param("cliente"));
}

function formAgendamento(s, ag, aoSalvar, lojaPadrao, clientePadrao) {
  const clientes = buscarClientes("", lojaDaSessao(s));
  const hoje = new Date().toISOString().slice(0, 10);
  abrirModal({ titulo: ag ? "Reagendar" : "Novo agendamento",
    html: `<div class="campos-2"><div class="campo"><label for="na-tipo">Tipo</label><select id="na-tipo" ${ag ? "disabled" : ""}><option value="consultoria">Consultoria</option><option value="retirada" ${ag && ag.tipo === "retirada" ? "selected" : ""}>Retirada</option></select></div>
      <div class="campo"><label for="na-cli">Cliente</label><select id="na-cli" ${ag ? "disabled" : ""}>${clientes.map(c => `<option value="${c.id}" ${(ag ? ag.clienteId : clientePadrao) === c.id ? "selected" : ""}>${escapeHTML(c.nome)}</option>`).join("")}</select></div></div>
      <div class="campos-2"><div class="campo"><label for="na-data">Data</label><input type="date" id="na-data" min="${hoje}" value="${ag ? ag.data : hoje}"></div><div class="campo"><label for="na-hora">Horário</label><select id="na-hora">${["10:00", "11:00", "12:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"].map(h => `<option ${ag && ag.hora === h ? "selected" : ""}>${h}</option>`).join("")}</select></div></div>
      <div class="campo"><label for="na-int">Interesse</label><input id="na-int" value="${ag ? escapeHTML(ag.interesse) : "Perfume"}"></div>
      <div class="campo"><label for="na-obs">Observações</label><textarea id="na-obs" rows="2">${ag ? escapeHTML(ag.obs || "") : ""}</textarea></div>`,
    acoes: [{ texto: "Cancelar" }, { texto: "Salvar", classe: "btn-primario", acao: f => {
      const data = document.getElementById("na-data").value, hora = document.getElementById("na-hora").value;
      if (!data) return toast("Escolha a data.", "erro");
      const lojaId = ag ? ag.lojaId : (lojaPadrao || s.lojaId || "l1");
      if (getAgenda({ lojaId }).some(x => x.data === data && x.hora === hora && x.status === "agendada" && (!ag || x.id !== ag.id))) return toast("Horário já ocupado nesta loja.", "erro");
      const novo = ag ? Object.assign(ag, { data, hora, interesse: document.getElementById("na-int").value, obs: document.getElementById("na-obs").value })
        : { id: uid("ag"), tipo: document.getElementById("na-tipo").value, clienteId: document.getElementById("na-cli").value, lojaId, atendenteId: s.perfil === "atendente" ? s.id : null, data, hora, interesse: document.getElementById("na-int").value, status: "agendada", obs: document.getElementById("na-obs").value };
      salvarAgendamento(novo);
      if (!ag) adicionarNotificacao(novo.clienteId, `Sua ${novo.tipo} foi agendada para ${dataBR(data)} às ${hora}.`, "minhas-amostras.html");
      f(); toast(ag ? "Reagendado!" : "Agendamento criado!"); aoSalvar();
    } }]
  });
}
