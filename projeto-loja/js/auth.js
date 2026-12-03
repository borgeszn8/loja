/* =========================================================================
   auth.js — Autenticação demonstrativa (LocalStorage)
   -------------------------------------------------------------------------
   ATENÇÃO: autenticação apenas simulada para o protótipo. Em produção, o
   login deve ser feito no backend, com senhas criptografadas e tokens.
   ========================================================================= */

function getSessao() { return DB.get("sessao"); }
function encerrarSessao() { DB.remove("sessao"); }
function painelDoPerfil(perfil) {
  return { cliente: "cliente.html", atendente: "atendente.html", administrador: "administrador.html" }[perfil] || "login.html";
}

/** Inicia a sessão e, para clientes, une sacola e favoritos do visitante à conta */
function iniciarSessao(perfil, usuario) {
  const sessao = { perfil, id: usuario.id, nome: usuario.nome, lojaId: usuario.lojaId || null, inicio: new Date().toISOString() };
  if (perfil === "cliente") {
    const c = getClientePorId(usuario.id);
    const carVis = DB.get("carrinho_visitante", []);
    carVis.forEach(item => {
      const ex = c.carrinho.find(i => i.variacaoId === item.variacaoId);
      if (ex) ex.qtd += item.qtd; else c.carrinho.push(item);
    });
    if (carVis.length) c.carrinhoAtualizado = new Date().toISOString();
    c.favoritos = [...new Set([...c.favoritos, ...DB.get("favoritos_visitante", [])])];
    salvarCliente(c);
    DB.set("carrinho_visitante", []);
    DB.set("favoritos_visitante", []);
  }
  DB.set("sessao", sessao);
  return sessao;
}

/** Login por CPF ou e-mail + senha */
function autenticar(identificador, senha, perfil) {
  const id = String(identificador).trim().toLowerCase();
  const dig = id.replace(/\D/g, "");
  let fonte = perfil === "cliente" ? getClientes() : getAtendentes();
  let perfilFinal = perfil;
  let u = fonte.find(x => x.email.toLowerCase() === id || (dig.length === 11 && x.cpf === dig));
  // A opção "Atendente" também atende a equipe administrativa
  if (!u && perfil === "atendente") {
    u = getAdmins().find(x => x.email.toLowerCase() === id);
    if (u) perfilFinal = "administrador";
  }
  if (!u || u.senha !== senha) return { ok: false, mensagem: "CPF/e-mail ou senha incorretos." };
  if (perfilFinal === "atendente" && !u.ativo) return { ok: false, mensagem: "Seu acesso está desativado. Procure a administração." };
  return { ok: true, sessao: iniciarSessao(perfilFinal, u) };
}

/** Acesso rápido pelos botões "Entrar como" */
function loginDemo(perfil) {
  const u = perfil === "cliente" ? getClientePorId("c1") : perfil === "atendente" ? getAtendentePorId("a1") : getAdmins()[0];
  return iniciarSessao(perfil, u);
}

function logout() {
  encerrarSessao();
  location.href = url("index.html");
}

/**
 * Proteção de páginas internas: o <body> informa os perfis permitidos em
 * data-perfis="cliente" ou data-perfis="atendente,administrador".
 * Executa assim que o script carrega, antes de qualquer renderização.
 */
(function protegerPagina() {
  const perfis = document.body && document.body.dataset.perfis;
  window.ACESSO_NEGADO = false;
  if (!perfis) return;
  const s = getSessao();
  if (!s || !perfis.split(",").includes(s.perfil)) {
    window.ACESSO_NEGADO = true;
    const destino = location.pathname.split("/").pop() + location.search;
    location.replace(pagina("login.html?redirect=" + encodeURIComponent(destino) + (s ? "&negado=1" : "")));
  }
})();

/* =========================================================================
   Tela de login e cadastro
   ========================================================================= */
document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page;
  if (page === "login") iniciarLogin();
  if (page === "cadastro") iniciarCadastro();
});

function iniciarLogin() {
  const form = document.getElementById("form-login");
  const params = new URLSearchParams(location.search);
  const redirect = params.get("redirect");
  const aviso = document.getElementById("login-aviso");
  if (params.get("negado")) { aviso.textContent = "Seu perfil não tem acesso a essa página. Entre com o perfil correto."; aviso.hidden = false; }
  else if (redirect) { aviso.textContent = "Entre na sua conta para continuar."; aviso.hidden = false; }

  const sessao = getSessao();
  if (sessao && !redirect) {
    const box = document.getElementById("login-sessao");
    box.innerHTML = `Você já está conectada como <strong>${escapeHTML(sessao.nome)}</strong>. <a href="${painelDoPerfil(sessao.perfil)}">Ir para o painel</a>`;
    box.hidden = false;
  }

  const irPara = s => {
    let destino = painelDoPerfil(s.perfil);
    if (redirect && !/login|cadastro/.test(redirect)) destino = redirect;
    toast(`Bem-vinda, ${s.nome.split(" ")[0]}!`);
    setTimeout(() => (location.href = destino), 500);
  };

  form.addEventListener("submit", e => {
    e.preventDefault();
    limparErros(form);
    const ident = form.identificador.value.trim();
    const senha = form.senha.value;
    const perfil = form.perfil.value;
    let ok = true;
    if (!ident) { erroCampo(form.identificador, "Informe seu CPF ou e-mail."); ok = false; }
    else if (/^[\d.\-\s]+$/.test(ident) && !validarCPF(ident)) { erroCampo(form.identificador, "CPF inválido."); ok = false; }
    else if (/[a-z@]/i.test(ident) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ident)) { erroCampo(form.identificador, "E-mail inválido."); ok = false; }
    if (senha.length < 6) { erroCampo(form.senha, "A senha deve ter pelo menos 6 caracteres."); ok = false; }
    if (!ok) return;
    const r = autenticar(ident, senha, perfil);
    if (!r.ok) { erroCampo(form.senha, r.mensagem); return; }
    irPara(r.sessao);
  });

  document.querySelectorAll("[data-demo]").forEach(b => b.addEventListener("click", () => irPara(loginDemo(b.dataset.demo))));

  document.getElementById("esqueci-senha").addEventListener("click", () => {
    const m = abrirModal({
      titulo: "Recuperar senha",
      html: `<p class="texto-suave">Informe o e-mail cadastrado. Enviaremos as instruções para criar uma nova senha.</p>
             <div class="campo"><label for="rec-email">E-mail</label><input id="rec-email" type="email" placeholder="seu@email.com"></div>
             <p class="nota-demo">Demonstração: nenhum e-mail será enviado.</p>`,
      acoes: [{ texto: "Cancelar", classe: "btn-contorno" }, {
        texto: "Enviar instruções", classe: "btn-primario", acao: fechar => {
          const v = document.getElementById("rec-email").value;
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { toast("Informe um e-mail válido.", "erro"); return; }
          fechar(); toast("Se o e-mail estiver cadastrado, você receberá as instruções.", "info");
        }
      }]
    });
  });
  aplicarMostrarSenha(form);
}

function iniciarCadastro() {
  const form = document.getElementById("form-cadastro");
  mascaraCPF(form.cpf); mascaraTelefone(form.telefone);
  aplicarMostrarSenha(form);
  form.addEventListener("submit", e => {
    e.preventDefault();
    limparErros(form);
    let ok = true;
    const f = form;
    const regras = [
      [f.nome.value.trim().split(" ").length < 2, f.nome, "Informe nome e sobrenome."],
      [!validarCPF(f.cpf.value), f.cpf, "CPF inválido."],
      [getClientes().some(c => c.cpf === f.cpf.value.replace(/\D/g, "")), f.cpf, "Já existe uma conta com este CPF."],
      [!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value), f.email, "E-mail inválido."],
      [getClientes().some(c => c.email.toLowerCase() === f.email.value.toLowerCase()), f.email, "Já existe uma conta com este e-mail."],
      [f.telefone.value.replace(/\D/g, "").length < 10, f.telefone, "Telefone inválido. Use DDD + número."],
      [!f.nascimento.value, f.nascimento, "Informe sua data de nascimento."],
      [f.senha.value.length < 6, f.senha, "A senha deve ter pelo menos 6 caracteres."],
      [f.senha.value !== f.confirmar.value, f.confirmar, "As senhas não conferem."],
      [!f.termos.checked, f.termos, "É preciso aceitar os termos e a política de privacidade."]
    ];
    regras.forEach(([falha, campo, msg]) => { if (falha && !campo.closest(".campo, .check").classList.contains("campo--erro")) { erroCampo(campo, msg); ok = false; } });
    if (!ok) { form.querySelector(".campo--erro input, .campo--erro")?.focus?.(); return; }
    const cliente = {
      id: uid("c"), nome: f.nome.value.trim(), email: f.email.value.trim(), senha: f.senha.value, cpf: f.cpf.value.replace(/\D/g, ""),
      telefone: f.telefone.value, nascimento: f.nascimento.value, lojaOrigem: "site", pontos: 100, pontosTotais: 100,
      favoritos: [], carrinho: [], perfilOlfativo: { familias: [], notas: [], intensidade: "", quiz: null }, tipoPele: "",
      buscas: [], contato: { whatsapp: true, email: f.marketing.checked, sms: false },
      consentimentos: { marketing: f.marketing.checked, cookies: true, termos: true }, enderecos: [], observacoes: "", cadastro: new Date().toISOString()
    };
    salvarCliente(cliente);
    adicionarEventoJornada({ clienteId: cliente.id, canal: "site", lojaId: null, tipo: "cadastro", descricao: "Criou a conta no site e ganhou 100 pontos de boas-vindas." });
    iniciarSessao("cliente", cliente);
    toast("Conta criada! Você ganhou 100 pontos de boas-vindas.");
    setTimeout(() => (location.href = "cliente.html"), 700);
  });
}

/* ---- Utilitários de formulário (usados em várias telas) ---- */
function erroCampo(campo, msg) {
  const box = campo.closest(".campo, .check") || campo.parentElement;
  box.classList.add("campo--erro");
  let el = box.querySelector(".campo__erro");
  if (!el) { el = document.createElement("p"); el.className = "campo__erro"; el.setAttribute("role", "alert"); box.appendChild(el); }
  el.textContent = msg;
  campo.setAttribute("aria-invalid", "true");
}
function limparErros(form) {
  form.querySelectorAll(".campo--erro").forEach(b => b.classList.remove("campo--erro"));
  form.querySelectorAll(".campo__erro").forEach(e => e.remove());
  form.querySelectorAll("[aria-invalid]").forEach(e => e.removeAttribute("aria-invalid"));
}
function aplicarMostrarSenha(escopo) {
  escopo.querySelectorAll("[data-mostrar-senha]").forEach(btn => btn.addEventListener("click", () => {
    const input = btn.parentElement.querySelector("input");
    const mostrar = input.type === "password";
    input.type = mostrar ? "text" : "password";
    btn.setAttribute("aria-label", mostrar ? "Ocultar senha" : "Mostrar senha");
    btn.innerHTML = `<i data-lucide="${mostrar ? "eye-off" : "eye"}"></i>`;
    icones();
  }));
}
