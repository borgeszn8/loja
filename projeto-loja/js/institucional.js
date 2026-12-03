/* =========================================================================
   institucional.js — Amostras e consultoria, lojas físicas e contato
   ========================================================================= */

document.addEventListener("DOMContentLoaded", () => {
  if (window.ACESSO_NEGADO) return;
  const page = document.body.dataset.page;
  if (page === "amostras") { paginaAmostras(); paginaConsultoria(); }
  if (page === "lojas") paginaLojas();
  if (page === "contato") paginaContato();
  icones();
});

const HORARIOS = ["10:00", "11:00", "12:00", "14:00", "15:00", "16:00", "17:00", "18:00"];

/* ---------- Solicitar amostras ---------- */
function paginaAmostras() {
  const alvo = document.getElementById("form-amostras"); if (!alvo) return;
  const disp = getProdutos().filter(p => p.amostra);
  let sel = [];
  alvo.innerHTML = `
    <p class="texto-suave">Escolha até ${CONFIG.MAX_AMOSTRAS} fragrâncias. As amostras são gratuitas (regra AINDA EM DEFINIÇÃO).</p>
    <div class="amostras-grade">${disp.map(p => `<label class="amostra-card"><input type="checkbox" value="${p.id}" data-am><img src="${imagemProduto(p)}" alt=""><span class="card-produto__marca">${escapeHTML(getMarcaPorId(p.marca).nome)}</span><strong>${escapeHTML(p.nome)}</strong><small>${escapeHTML(p.familia || "")}</small></label>`).join("")}</div>
    <p id="am-contador" class="texto-suave" aria-live="polite">0 de ${CONFIG.MAX_AMOSTRAS} selecionadas</p>
    <fieldset><legend>Como deseja receber?</legend>
      <label class="check"><input type="radio" name="am-entrega" value="envio" checked> <span>Receber em casa (com o próximo pedido ou envio simulado)</span></label>
      <label class="check"><input type="radio" name="am-entrega" value="retirada"> <span>Retirar na loja</span></label>
    </fieldset>
    <div class="campo" id="am-loja-campo" hidden><label for="am-loja">Loja</label><select id="am-loja">${getLojas(true).map(l => `<option value="${l.id}">${escapeHTML(l.nome)}</option>`).join("")}</select></div>
    ${dadosContatoHTML("am")}
    <button class="btn btn-primario" id="am-enviar"><i data-lucide="send"></i> Solicitar amostras</button>`;
  alvo.addEventListener("change", e => {
    if (e.target.matches("[data-am]")) {
      if (e.target.checked && sel.length >= CONFIG.MAX_AMOSTRAS) { e.target.checked = false; return toast(`Escolha no máximo ${CONFIG.MAX_AMOSTRAS} amostras.`, "erro"); }
      sel = [...alvo.querySelectorAll("[data-am]:checked")].map(i => i.value);
      e.target.closest(".amostra-card").classList.toggle("ativa", e.target.checked);
      document.getElementById("am-contador").textContent = `${sel.length} de ${CONFIG.MAX_AMOSTRAS} selecionadas`;
    }
    if (e.target.name === "am-entrega") document.getElementById("am-loja-campo").hidden = e.target.value !== "retirada";
  });
  mascaraTelefone(document.getElementById("am-tel"));
  document.getElementById("am-enviar").addEventListener("click", e => {
    e.preventDefault();
    if (!sel.length) return toast("Escolha pelo menos uma amostra.", "erro");
    const contato = validarContato(alvo, "am"); if (!contato) return;
    const entrega = alvo.querySelector('input[name="am-entrega"]:checked').value;
    const lojaId = entrega === "retirada" ? document.getElementById("am-loja").value : "l1";
    const c = clienteAtual();
    salvarAgendamento({ id: uid("ag"), tipo: "amostra", clienteId: c ? c.id : null, contato: c ? null : { nome: contato.nome }, lojaId, atendenteId: null, data: new Date().toISOString().slice(0, 10), hora: "—", interesse: "Amostras", produtos: sel, entrega, status: "solicitada", obs: "" });
    if (c) adicionarEventoJornada({ clienteId: c.id, canal: "site", lojaId: entrega === "retirada" ? lojaId : null, tipo: "amostra", descricao: `Solicitou ${sel.length} amostra(s).`, detalhes: sel.map(id => getProdutoPorId(id).nome).join(", ") });
    abrirModal({ titulo: "Amostras solicitadas!", html: `<p>Recebemos sua solicitação de <strong>${sel.length} amostra(s)</strong>: ${sel.map(id => escapeHTML(getProdutoPorId(id).nome)).join(", ")}.</p><p>${entrega === "retirada" ? `Retire na <strong>${escapeHTML(getLojaPorId(lojaId).nome)}</strong> a partir de amanhã.` : "Enviaremos junto com seu próximo pedido ou por envio simulado."}</p>${c ? `<p>Acompanhe em <a href="minhas-amostras.html">Amostras e consultorias</a>.</p>` : ""}<p class="nota-demo">Solicitação demonstrativa salva neste navegador.</p>`, acoes: [{ texto: "Fechar", classe: "btn-primario" }] });
    paginaAmostras(); icones();
  });
  icones();
}

/* ---------- Agendar consultoria ---------- */
function paginaConsultoria() {
  const alvo = document.getElementById("form-consultoria"); if (!alvo) return;
  const hoje = new Date(); const min = hoje.toISOString().slice(0, 10);
  alvo.innerHTML = `
    <div class="campos-2">
      <div class="campo"><label for="co-loja">Loja</label><select id="co-loja">${getLojas(true).map(l => `<option value="${l.id}">${escapeHTML(l.nome)}</option>`).join("")}</select></div>
      <div class="campo"><label for="co-interesse">Interesse</label><select id="co-interesse"><option>Perfume</option><option>Presente</option><option>Skincare</option><option>Maquiagem</option><option>Body splash e hidratantes</option></select></div>
    </div>
    <div class="campo"><label for="co-data">Data</label><input type="date" id="co-data" min="${min}" value="${min}"></div>
    <p class="rotulo-campo">Horários disponíveis</p>
    <div class="horarios" id="co-horarios" role="radiogroup" aria-label="Horários disponíveis"></div>
    ${dadosContatoHTML("co")}
    <div class="campo"><label for="co-obs">Conte um pouco do que procura (opcional)</label><textarea id="co-obs" rows="2" placeholder="Ex.: perfume floral para o trabalho"></textarea></div>
    <button class="btn btn-primario" id="co-enviar"><i data-lucide="calendar-check"></i> Agendar consultoria</button>`;
  let hora = null;
  const horarios = () => {
    const loja = document.getElementById("co-loja").value, data = document.getElementById("co-data").value;
    const ocupados = getAgenda({ lojaId: loja }).filter(a => a.data === data && a.status !== "cancelada").map(a => a.hora);
    const ehHoje = data === min;
    hora = null;
    document.getElementById("co-horarios").innerHTML = HORARIOS.map(h => { const passado = ehHoje && +h.slice(0, 2) <= new Date().getHours(); const off = ocupados.includes(h) || passado; return `<button type="button" class="variacao" role="radio" aria-checked="false" data-h="${h}" ${off ? "disabled" : ""}>${h}</button>`; }).join("");
  };
  alvo.addEventListener("click", e => { const b = e.target.closest("[data-h]"); if (!b) return; hora = b.dataset.h; alvo.querySelectorAll("[data-h]").forEach(x => { x.classList.toggle("ativa", x === b); x.setAttribute("aria-checked", x === b); }); });
  document.getElementById("co-loja").addEventListener("change", horarios);
  document.getElementById("co-data").addEventListener("change", horarios);
  horarios();
  mascaraTelefone(document.getElementById("co-tel"));
  document.getElementById("co-enviar").addEventListener("click", e => {
    e.preventDefault();
    if (!hora) return toast("Escolha um horário disponível.", "erro");
    const contato = validarContato(alvo, "co"); if (!contato) return;
    const c = clienteAtual();
    const lojaId = document.getElementById("co-loja").value;
    const atend = getAtendentes().find(a => a.lojaId === lojaId && a.ativo);
    const ag = salvarAgendamento({ id: uid("ag"), tipo: "consultoria", clienteId: c ? c.id : null, contato: c ? null : { nome: contato.nome }, lojaId, atendenteId: atend ? atend.id : null, data: document.getElementById("co-data").value, hora, interesse: document.getElementById("co-interesse").value, status: "agendada", obs: document.getElementById("co-obs").value });
    if (c) adicionarEventoJornada({ clienteId: c.id, canal: "site", lojaId, tipo: "consultoria", descricao: `Agendou consultoria (${ag.interesse}) para ${dataBR(ag.data)} às ${hora}.` });
    if (atend) adicionarNotificacao(atend.id, `Nova consultoria agendada: ${contato.nome}, ${dataBR(ag.data)} às ${hora}.`, "agenda.html");
    abrirModal({ titulo: "Consultoria agendada!", html: `<p><strong>${escapeHTML(getLojaPorId(lojaId).nome)}</strong><br>${dataBR(ag.data)} às ${hora} • ${escapeHTML(ag.interesse)}${atend ? `<br>Consultora: ${escapeHTML(atend.nome)}` : ""}</p><p>Enviaremos um lembrete no dia anterior (simulado).</p><p class="nota-demo">Agendamento demonstrativo.</p>`, acoes: [{ texto: "Fechar", classe: "btn-primario" }] });
    horarios();
  });
}

function dadosContatoHTML(px) {
  const c = clienteAtual();
  if (c) return `<p class="msg msg--info"><i data-lucide="user-check"></i> <span>Usaremos os dados da sua conta: <strong>${escapeHTML(c.nome)}</strong> • ${mascararTelefone(c.telefone)}</span></p>`;
  return `<div class="campos-3"><div class="campo"><label for="${px}-nome">Nome</label><input id="${px}-nome" autocomplete="name"></div>
    <div class="campo"><label for="${px}-tel">Telefone/WhatsApp</label><input id="${px}-tel" inputmode="tel" autocomplete="tel"></div>
    <div class="campo"><label for="${px}-email">E-mail</label><input id="${px}-email" type="email" autocomplete="email"></div></div>
    <label class="check"><input type="checkbox" id="${px}-lgpd"> <span>Autorizo o contato para esta solicitação, conforme a <a href="contato.html#privacidade">Política de Privacidade</a>.</span></label>`;
}
function validarContato(escopo, px) {
  const c = clienteAtual(); if (c) return { nome: c.nome };
  limparErros(escopo);
  const n = document.getElementById(px + "-nome"), t = document.getElementById(px + "-tel"), e = document.getElementById(px + "-email"), l = document.getElementById(px + "-lgpd");
  let ok = true;
  if (n.value.trim().length < 3) { erroCampo(n, "Informe seu nome."); ok = false; }
  if (t.value.replace(/\D/g, "").length < 10) { erroCampo(t, "Telefone inválido."); ok = false; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.value)) { erroCampo(e, "E-mail inválido."); ok = false; }
  if (!l.checked) { erroCampo(l, "Autorize o contato para continuar."); ok = false; }
  return ok ? { nome: n.value.trim() } : null;
}

/* ---------- Lojas ---------- */
function paginaLojas() {
  const alvo = document.getElementById("lista-lojas");
  alvo.innerHTML = getLojas(true).filter(l => l.ativo).map(l => `
    <article class="loja-detalhe card" id="${l.id}">
      <div class="loja-detalhe__mapa" aria-hidden="true"><span class="loja-detalhe__pin"><i data-lucide="map-pin"></i></span><small>Mapa ilustrativo</small></div>
      <div class="loja-detalhe__info">
        <span class="badge badge--rose">${escapeHTML(l.tipo)}</span>
        <h2>${escapeHTML(l.nome)}</h2>
        <p><i data-lucide="map-pin"></i> ${escapeHTML(l.endereco)} — ${escapeHTML(l.cidade)} • CEP ${l.cep}</p>
        <p><i data-lucide="clock"></i> ${escapeHTML(l.horario)}</p>
        <p><i data-lucide="phone"></i> ${escapeHTML(l.telefone)}</p>
        <p class="texto-suave">Endereço, telefone e horário: AINDA EM DEFINIÇÃO.</p>
        <div class="linha-flex">
          <a class="btn btn-primario btn-sm" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l.endereco)}" target="_blank" rel="noopener"><i data-lucide="navigation"></i> Como chegar</a>
          <a class="btn btn-contorno btn-sm" href="amostras.html#consultoria"><i data-lucide="calendar-heart"></i> Agendar consultoria</a>
          <a class="btn btn-whatsapp btn-sm" href="https://wa.me/${CONFIG.WHATSAPP}" target="_blank" rel="noopener"><i data-lucide="message-circle"></i> WhatsApp</a>
        </div>
      </div>
    </article>`).join("");
}

/* ---------- Contato ---------- */
function paginaContato() {
  const f = document.getElementById("form-contato");
  mascaraTelefone(f.telefone);
  const c = clienteAtual();
  if (c) { f.nome.value = c.nome; f.email.value = c.email; f.telefone.value = c.telefone; }
  f.addEventListener("submit", e => {
    e.preventDefault(); limparErros(f);
    let ok = true;
    if (f.nome.value.trim().length < 3) { erroCampo(f.nome, "Informe seu nome."); ok = false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value)) { erroCampo(f.email, "E-mail inválido."); ok = false; }
    if (f.mensagem.value.trim().length < 10) { erroCampo(f.mensagem, "Escreva uma mensagem com pelo menos 10 caracteres."); ok = false; }
    if (!f.lgpd.checked) { erroCampo(f.lgpd, "É preciso autorizar o uso dos dados para responder."); ok = false; }
    if (!ok) return;
    f.reset(); toast("Mensagem enviada! Responderemos em até 1 dia útil (demonstração).");
  });
}
