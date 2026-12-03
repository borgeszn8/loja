/* =========================================================================
   checkout.js — Finalização SIMULADA em etapas
   Identificação → Entrega → Pagamento → Revisão → Confirmação.
   IMPORTANTE: nenhum dado de pagamento é coletado (sem número de cartão,
   validade ou CVV). Pix, cartão e boleto são apenas ilustrativos.
   ========================================================================= */

document.addEventListener("DOMContentLoaded", () => {
  if (document.body.dataset.page !== "checkout") return;
  if (!getCarrinho().length) {
    document.getElementById("checkout-app").innerHTML = estadoVazio("shopping-bag", "Sua sacola está vazia", "Adicione produtos para finalizar a compra.", `<a class="btn btn-primario" href="catalogo.html">Ver produtos</a>`);
    icones(); return;
  }
  const c = clienteAtual();
  const end = c && c.enderecos[0];
  CK.estado = {
    etapa: c ? 2 : 1, visitante: null,
    entrega: { tipo: "envio", lojaId: "l1", cep: getExtras().cep || (end ? end.cep : ""), rua: end ? end.rua : "", numero: end ? end.numero : "", bairro: end ? end.bairro : "", cidade: end ? end.cidade : "", complemento: "" },
    pagamento: { tipo: "pix", parcelas: 1 }
  };
  CK.render();
});

const ETAPAS_CK = ["Identificação", "Entrega", "Pagamento", "Revisão", "Confirmação"];

const CK = {
  estado: null,
  resumo() {
    const r = resumoSacola();
    const e = this.estado.entrega;
    if (e.tipo === "retirada") { r.total = +(r.total - (r.frete || 0)).toFixed(2); r.frete = 0; r.freteInfo = { nome: "Retirada na loja", prazo: "a partir de 2h" }; }
    else if (r.frete === null) { const ops = calcularFrete(e.cep, r.subtotal); if (ops) { r.freteInfo = ops[0]; r.frete = r.freteGratisCupom ? 0 : ops[0].valor; r.total = +(r.total + r.frete).toFixed(2); } }
    r.pix = this.estado.pagamento.tipo === "pix" ? +(r.total * CONFIG.PIX_DESCONTO).toFixed(2) : 0;
    r.final = +(r.total - r.pix).toFixed(2);
    return r;
  },
  render() {
    const s = this.estado, app = document.getElementById("checkout-app");
    const r = this.resumo();
    app.innerHTML = `
      <ol class="etapas" aria-label="Etapas do checkout">${ETAPAS_CK.map((t, i) => `<li class="${i + 1 < s.etapa ? "feita" : i + 1 === s.etapa ? "atual" : ""}" ${i + 1 === s.etapa ? 'aria-current="step"' : ""}><span>${i + 1 < s.etapa ? '<i data-lucide="check"></i>' : i + 1}</span>${t}</li>`).join("")}</ol>
      <div class="checkout">
        <section class="card checkout__etapa" id="etapa" aria-live="polite">${this["etapa" + s.etapa]()}</section>
        ${s.etapa < 5 ? `<aside class="card resumo checkout__resumo"><h2 class="h3">Resumo</h2>
          <ul class="resumo-itens">${itensDetalhados().map(i => `<li><img src="${imagemProduto(i.produto, { cor: i.variacao.cor })}" alt=""><span>${escapeHTML(i.produto.nome)}<small>${escapeHTML(i.variacao.rotulo)} • ${i.qtd}x</small></span><strong>${moeda(i.total)}</strong></li>`).join("")}</ul>
          <dl class="totais"><div><dt>Subtotal</dt><dd>${moeda(r.subtotal)}</dd></div>
            ${r.desconto ? `<div class="desconto"><dt>Cupom ${escapeHTML(r.cupom.codigo)}</dt><dd>- ${moeda(r.desconto)}</dd></div>` : ""}
            <div><dt>Frete${r.freteInfo ? ` (${r.freteInfo.nome})` : ""}</dt><dd>${r.frete === null ? "—" : r.frete === 0 ? "Grátis" : moeda(r.frete)}</dd></div>
            ${r.presente ? `<div><dt>Embalagem presente</dt><dd>${moeda(r.presente)}</dd></div>` : ""}
            ${r.pix ? `<div class="desconto"><dt>Desconto Pix</dt><dd>- ${moeda(r.pix)}</dd></div>` : ""}
            <div class="total"><dt>Total</dt><dd>${moeda(r.final)}</dd></div></dl>
          <a href="carrinho.html" class="link-btn"><i data-lucide="pencil"></i> Editar sacola</a>
          <p class="nota-demo">Demonstração: nenhum dado de pagamento é coletado.</p></aside>` : ""}
      </div>`;
    icones();
    this.ligar();
    window.scrollTo({ top: 0, behavior: "smooth" });
  },
  ir(n) { this.estado.etapa = n; this.render(); },

  /* ---------- 1. Identificação ---------- */
  etapa1() {
    return `<h2>Identificação</h2>
      <p class="texto-suave">Entre na sua conta para acumular pontos, acompanhar o pedido e usar seus endereços salvos.</p>
      <div class="grade-2 escolha-ident">
        <div class="opcao-card"><i data-lucide="user-check"></i><h3>Já tenho conta</h3><p>Entre e continue de onde parou.</p><a class="btn btn-primario btn-bloco" href="login.html?redirect=checkout.html">Entrar</a><a class="link-btn" href="cadastro.html">Criar conta</a></div>
        <form class="opcao-card" id="form-visitante" novalidate><i data-lucide="user"></i><h3>Continuar como visitante</h3>
          <div class="campo"><label for="v-nome">Nome</label><input id="v-nome" autocomplete="name"></div>
          <div class="campo"><label for="v-email">E-mail</label><input id="v-email" type="email" autocomplete="email"></div>
          <p class="nota-demo">Demonstrativo: use dados fictícios.</p>
          <button class="btn btn-contorno btn-bloco">Continuar</button></form>
      </div>`;
  },
  /* ---------- 2. Entrega ---------- */
  etapa2() {
    const e = this.estado.entrega, sub = subtotalCarrinho();
    const ops = calcularFrete(e.cep, sub);
    return `<h2>Entrega</h2>
      <div class="opcoes-entrega" role="radiogroup" aria-label="Forma de entrega">
        <label class="opcao-card opcao-card--radio${e.tipo === "envio" ? " ativa" : ""}"><input type="radio" name="tipo" value="envio" ${e.tipo === "envio" ? "checked" : ""}><i data-lucide="truck"></i><span><strong>Receber em casa</strong><small>${ops ? `${ops[0].prazo} • ${ops[0].valor === 0 ? "Grátis" : moeda(ops[0].valor)}` : "Informe o CEP"}</small></span></label>
        <label class="opcao-card opcao-card--radio${e.tipo === "retirada" ? " ativa" : ""}"><input type="radio" name="tipo" value="retirada" ${e.tipo === "retirada" ? "checked" : ""}><i data-lucide="store"></i><span><strong>Retirar na loja</strong><small>Grátis • a partir de 2h</small></span></label>
      </div>
      <form id="form-entrega" novalidate>
      ${e.tipo === "envio" ? `
        <div class="campos-3"><div class="campo"><label for="e-cep">CEP</label><input id="e-cep" name="cep" inputmode="numeric" value="${escapeHTML(e.cep)}"></div>
          <div class="campo" style="grid-column:span 2"><label for="e-rua">Rua</label><input id="e-rua" name="rua" value="${escapeHTML(e.rua)}"></div></div>
        <div class="campos-3"><div class="campo"><label for="e-num">Número</label><input id="e-num" name="numero" value="${escapeHTML(e.numero)}"></div>
          <div class="campo"><label for="e-comp">Complemento</label><input id="e-comp" name="complemento" value="${escapeHTML(e.complemento)}"></div>
          <div class="campo"><label for="e-bairro">Bairro</label><input id="e-bairro" name="bairro" value="${escapeHTML(e.bairro)}"></div></div>
        <div class="campo"><label for="e-cidade">Cidade/UF</label><input id="e-cidade" name="cidade" value="${escapeHTML(e.cidade)}"></div>
        ${ops ? `<fieldset><legend>Opção de frete (simulado)</legend>${ops.map(o => `<label class="opcao-frete"><input type="radio" name="frete" value="${o.id}" ${getExtras().freteOpcao === o.id ? "checked" : ""}><span><strong>${o.nome}</strong> <small>${o.prazo}</small></span><b>${o.valor === 0 ? "Grátis" : moeda(o.valor)}</b></label>`).join("")}</fieldset>` : ""}`
      : `<div class="lojas-escolha">${getLojas(true).map(l => {
          const disp = itensDetalhados().every(i => estoqueVariacao(i.variacao, l.id) >= i.qtd);
          return `<label class="opcao-card opcao-card--radio${e.lojaId === l.id ? " ativa" : ""}"><input type="radio" name="loja" value="${l.id}" ${e.lojaId === l.id ? "checked" : ""}><i data-lucide="map-pin"></i><span><strong>${escapeHTML(l.nome)}</strong><small>${escapeHTML(l.endereco)} • ${escapeHTML(l.horario)}</small>${disp ? `<span class="badge badge--ok">Todos os itens disponíveis</span>` : `<span class="badge badge--aviso">Alguns itens chegam em até 2 dias</span>`}</span></label>`;
        }).join("")}</div>`}
        <div class="checkout__nav">${clienteAtual() ? `<a class="btn btn-claro" href="carrinho.html">Voltar à sacola</a>` : `<button type="button" class="btn btn-claro" data-voltar="1">Voltar</button>`}<button class="btn btn-primario">Continuar para pagamento</button></div>
      </form>`;
  },
  /* ---------- 3. Pagamento ---------- */
  etapa3() {
    const p = this.estado.pagamento, r = this.resumo();
    const max = parcelamento(r.total).n;
    return `<h2>Pagamento</h2>
      <p class="msg msg--aviso"><i data-lucide="shield-alert"></i> Ambiente de demonstração: nenhum dado de pagamento é solicitado ou armazenado.</p>
      <div class="opcoes-pagamento" role="radiogroup" aria-label="Forma de pagamento">
        ${[["pix", "qr-code", "Pix", `${Math.round(CONFIG.PIX_DESCONTO * 100)}% de desconto • aprovação imediata`], ["cartao", "credit-card", "Cartão de crédito", `até ${max}x sem juros`], ["boleto", "barcode", "Boleto bancário", "vencimento em 3 dias úteis"]].map(([k, ic, t, d]) => `<label class="opcao-card opcao-card--radio${p.tipo === k ? " ativa" : ""}"><input type="radio" name="pag" value="${k}" ${p.tipo === k ? "checked" : ""}><i data-lucide="${ic}"></i><span><strong>${t}</strong><small>${d}</small></span></label>`).join("")}
      </div>
      ${p.tipo === "cartao" ? `<div class="campo"><label for="parcelas">Parcelas</label><select id="parcelas">${Array.from({ length: max }, (_, i) => `<option value="${i + 1}" ${p.parcelas === i + 1 ? "selected" : ""}>${i + 1}x de ${moeda(r.total / (i + 1))} sem juros</option>`).join("")}</select></div><p class="texto-suave">No protótipo não há campos de número do cartão, validade ou CVV. A integração com o meio de pagamento será feita no backend (AINDA EM DEFINIÇÃO).</p>` : ""}
      ${p.tipo === "pix" ? `<p class="texto-suave">O QR Code ilustrativo será exibido na confirmação.</p>` : ""}
      ${p.tipo === "boleto" ? `<p class="texto-suave">O boleto ilustrativo será exibido na confirmação. O pedido é aprovado após a compensação (simulada).</p>` : ""}
      <div class="checkout__nav"><button class="btn btn-claro" data-voltar="2">Voltar</button><button class="btn btn-primario" id="ir-revisao">Revisar pedido</button></div>`;
  },
  /* ---------- 4. Revisão ---------- */
  etapa4() {
    const s = this.estado, r = this.resumo(), c = clienteAtual(), e = s.entrega;
    const ex = getExtras();
    return `<h2>Revisão</h2>
      <div class="revisao">
        <div><h3 class="h3"><i data-lucide="user"></i> Cliente</h3><p>${escapeHTML(c ? c.nome : s.visitante.nome)}<br><span class="texto-suave">${escapeHTML(c ? mascararEmail(c.email) : mascararEmail(s.visitante.email))}</span></p><button class="link-btn" data-voltar="1" ${c ? "hidden" : ""}>Alterar</button></div>
        <div><h3 class="h3"><i data-lucide="${e.tipo === "envio" ? "truck" : "store"}"></i> Entrega</h3><p>${e.tipo === "envio" ? `${escapeHTML(e.rua)}, ${escapeHTML(e.numero)} ${escapeHTML(e.complemento)}<br>${escapeHTML(e.bairro)} — ${escapeHTML(e.cidade)} • CEP ${escapeHTML(e.cep)}<br><span class="texto-suave">${r.freteInfo ? `${r.freteInfo.nome}: ${r.freteInfo.prazo}` : ""}</span>` : `Retirada na ${escapeHTML(getLojaPorId(e.lojaId).nome)}<br><span class="texto-suave">${escapeHTML(getLojaPorId(e.lojaId).endereco)}</span>`}</p><button class="link-btn" data-voltar="2">Alterar</button></div>
        <div><h3 class="h3"><i data-lucide="wallet"></i> Pagamento</h3><p>${ROTULO_PAGAMENTO[s.pagamento.tipo]}${s.pagamento.tipo === "cartao" ? ` em ${s.pagamento.parcelas}x de ${moeda(r.final / s.pagamento.parcelas)}` : ""} (simulado)</p><button class="link-btn" data-voltar="3">Alterar</button></div>
        ${ex.presente.ativo || ex.amostras.length ? `<div><h3 class="h3"><i data-lucide="gift"></i> Extras</h3><p>${ex.presente.ativo ? `Embalagem para presente${ex.presente.mensagem ? `: “${escapeHTML(ex.presente.mensagem)}”` : ""}<br>` : ""}${ex.amostras.length ? `Amostras: ${ex.amostras.map(id => escapeHTML(getProdutoPorId(id).nome)).join(", ")}` : ""}</p></div>` : ""}
      </div>
      <label class="check"><input type="checkbox" id="aceite"> <span>Li e concordo com os <a href="contato.html#termos" target="_blank">termos de uso</a> e a <a href="contato.html#trocas" target="_blank">política de troca</a>.</span></label>
      <div class="checkout__nav"><button class="btn btn-claro" data-voltar="3">Voltar</button><button class="btn btn-primario btn-lg" id="confirmar">Confirmar pedido • ${moeda(r.final)}</button></div>`;
  },
  /* ---------- 5. Confirmação ---------- */
  etapa5() {
    const p = this.estado.pedido;
    const qr = Array.from({ length: 21 * 21 }, (_, i) => { const x = i % 21, y = Math.floor(i / 21); const canto = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13); const borda = canto && (x % 6 === 0 || y % 6 === 0 || x === 20 || y === 20 || x === 14 || y === 14 || (x > 1 && x < 5 && ((y > 1 && y < 5) || (y > 15 && y < 19))) || (x > 15 && x < 19 && y > 1 && y < 5)); return canto ? borda : (Math.sin(i * 12.9898 + p.numero) * 43758.5453) % 1 > 0.5; });
    return `<div class="confirmacao">
      <span class="confirmacao__icone"><i data-lucide="check"></i></span>
      <p class="pretitulo">Pedido confirmado</p>
      <h2>Obrigada pela sua compra!</h2>
      <p>Seu pedido <strong>#${p.numero}</strong> foi registrado em ${dataHoraBR(p.data)}. ${p.clienteId ? "Você ganhou <strong>" + p.pontos + " pontos</strong> de fidelidade." : ""}</p>
      ${p.pagamento.tipo === "pix" ? `<div class="pix-demo"><div class="qr" role="img" aria-label="QR Code ilustrativo">${qr.map(b => `<i class="${b ? "on" : ""}"></i>`).join("")}</div><div><p><strong>Pix (ilustrativo)</strong></p><p class="texto-suave">Este QR Code é apenas demonstrativo e não realiza cobranças.</p><button class="btn btn-contorno btn-sm" data-acao="copiar" data-texto="PIX-DEMO-${p.numero}"><i data-lucide="copy"></i> Copiar código</button></div></div>` : ""}
      ${p.pagamento.tipo === "boleto" ? `<div class="boleto-demo"><p><strong>Boleto (ilustrativo)</strong></p><p class="codigo-barras" aria-hidden="true"></p><p class="texto-suave">00000.00000 00000.000000 00000.000000 0 ${String(p.numero).padStart(14, "0")}</p></div>` : ""}
      <div class="card confirmacao__resumo">
        <ul class="resumo-itens">${p.itens.map(i => `<li><span>${escapeHTML(i.nome)}<small>${escapeHTML(i.variacao)} • ${i.qtd}x</small></span><strong>${moeda(i.preco * i.qtd)}</strong></li>`).join("")}</ul>
        <dl class="totais"><div><dt>Entrega</dt><dd>${p.entrega.tipo === "envio" ? "Envio" : "Retirada na " + escapeHTML(getLojaPorId(p.entrega.lojaId).nome)}</dd></div><div><dt>Pagamento</dt><dd>${ROTULO_PAGAMENTO[p.pagamento.tipo]}${p.pagamento.parcelas > 1 ? ` (${p.pagamento.parcelas}x)` : ""}</dd></div><div class="total"><dt>Total</dt><dd>${moeda(p.total)}</dd></div></dl>
      </div>
      <div class="linha-flex" style="justify-content:center">${p.clienteId ? `<a class="btn btn-primario" href="meus-pedidos.html?pedido=${p.numero}">Acompanhar pedido</a>` : ""}<a class="btn btn-contorno" href="${url("index.html")}">Voltar à loja</a></div>
      <p class="nota-demo">Pedido criado apenas neste navegador (LocalStorage). Nenhuma cobrança foi realizada.</p>
    </div>`;
  },

  /* ---------- Eventos de cada etapa ---------- */
  ligar() {
    const s = this.estado, app = document.getElementById("checkout-app");
    app.querySelectorAll("[data-voltar]").forEach(b => b.addEventListener("click", () => this.ir(+b.dataset.voltar)));
    if (s.etapa === 1) {
      const f = document.getElementById("form-visitante");
      f.addEventListener("submit", e => {
        e.preventDefault(); limparErros(f);
        const nome = f.querySelector("#v-nome"), email = f.querySelector("#v-email");
        let ok = true;
        if (nome.value.trim().length < 3) { erroCampo(nome, "Informe seu nome."); ok = false; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) { erroCampo(email, "E-mail inválido."); ok = false; }
        if (!ok) return;
        s.visitante = { nome: nome.value.trim(), email: email.value.trim() }; this.ir(2);
      });
    }
    if (s.etapa === 2) {
      app.querySelectorAll('input[name="tipo"]').forEach(i => i.addEventListener("change", () => { this.salvarEntrega(); s.entrega.tipo = i.value; this.render(); }));
      app.querySelectorAll('input[name="loja"]').forEach(i => i.addEventListener("change", () => { s.entrega.lojaId = i.value; this.render(); }));
      app.querySelectorAll('input[name="frete"]').forEach(i => i.addEventListener("change", () => { this.salvarEntrega(); const ex = getExtras(); ex.freteOpcao = i.value; setExtras(ex); this.render(); }));
      const cep = document.getElementById("e-cep");
      if (cep) { mascaraCEP(cep); cep.addEventListener("change", () => { this.salvarEntrega(); if (calcularFrete(cep.value, 0)) { const ex = getExtras(); ex.cep = cep.value; setExtras(ex); this.render(); } }); }
      document.getElementById("form-entrega").addEventListener("submit", e => {
        e.preventDefault(); const f = e.target; limparErros(f);
        if (s.entrega.tipo === "envio") {
          this.salvarEntrega();
          let ok = true;
          [["cep", v => calcularFrete(v, 0), "CEP inválido."], ["rua", v => v.trim().length > 2, "Informe a rua."], ["numero", v => v.trim(), "Informe o número."], ["bairro", v => v.trim(), "Informe o bairro."], ["cidade", v => v.trim(), "Informe a cidade."]]
            .forEach(([k, fn, msg]) => { if (!fn(f[k].value)) { erroCampo(f[k], msg); ok = false; } });
          if (!ok) return;
          const ex = getExtras(); ex.cep = s.entrega.cep; setExtras(ex);
        }
        this.ir(3);
      });
    }
    if (s.etapa === 3) {
      app.querySelectorAll('input[name="pag"]').forEach(i => i.addEventListener("change", () => { s.pagamento.tipo = i.value; s.pagamento.parcelas = 1; this.render(); }));
      const pc = document.getElementById("parcelas"); if (pc) pc.addEventListener("change", () => (s.pagamento.parcelas = +pc.value));
      document.getElementById("ir-revisao").addEventListener("click", () => this.ir(4));
    }
    if (s.etapa === 4) document.getElementById("confirmar").addEventListener("click", () => {
      if (!document.getElementById("aceite").checked) return toast("Aceite os termos para confirmar o pedido.", "erro");
      this.finalizar();
    });
  },
  salvarEntrega() {
    const f = document.getElementById("form-entrega"); if (!f || !f.rua) return;
    ["cep", "rua", "numero", "complemento", "bairro", "cidade"].forEach(k => (this.estado.entrega[k] = f[k].value));
  },
  finalizar() {
    const s = this.estado, r = this.resumo(), c = clienteAtual(), ex = getExtras();
    const itens = itensDetalhados().map(i => ({ produtoId: i.produtoId, variacaoId: i.variacaoId, nome: i.produto.nome, variacao: i.variacao.rotulo, qtd: i.qtd, preco: i.variacao.preco }));
    const pedido = criarPedido({
      clienteId: c ? c.id : null, visitante: c ? null : { nome: s.visitante.nome }, itens,
      subtotal: +r.subtotal.toFixed(2), desconto: +(r.desconto + r.pix).toFixed(2), frete: r.frete || 0, total: r.final,
      pagamento: { tipo: s.pagamento.tipo, parcelas: s.pagamento.parcelas }, canal: "site",
      lojaId: s.entrega.tipo === "retirada" ? s.entrega.lojaId : "cd", atendenteId: null,
      entrega: { tipo: s.entrega.tipo, lojaId: s.entrega.tipo === "retirada" ? s.entrega.lojaId : null, endereco: s.entrega.tipo === "envio" ? `${s.entrega.rua}, ${s.entrega.numero} — ${s.entrega.cidade}` : null },
      cupom: r.cupom ? r.cupom.codigo : null, presente: ex.presente.ativo, mensagemPresente: ex.presente.mensagem, amostras: ex.amostras
    });
    if (c) adicionarNotificacao(c.id, `Recebemos seu pedido #${pedido.numero}. Acompanhe cada etapa por aqui.`, "meus-pedidos.html?pedido=" + pedido.numero);
    adicionarNotificacao("adm", `Novo pedido #${pedido.numero} pelo site (${moeda(pedido.total)}).`, "administrador.html?secao=pedidos");
    limparCarrinho();
    s.pedido = pedido;
    this.ir(5);
    toast(`Pedido #${pedido.numero} confirmado!`);
  }
};
