/* =========================================================================
   quiz.js — "Descubra sua fragrância" (questionário em passos)
   ========================================================================= */

const PERGUNTAS_QUIZ = [
  { id: "publico", titulo: "Para quem é a fragrância?", tipo: "unica", ops: [["feminino", "Para mim", "heart"], ["presente", "Para presentear", "gift"], ["masculino", "Para ele", "user"], ["unissex", "Sem distinção", "users"]] },
  { id: "ocasiao", titulo: "Em qual ocasião você vai usar?", tipo: "multipla", ops: [["dia", "Dia a dia", "sun"], ["trabalho", "Trabalho", "briefcase"], ["noite", "Noite", "moon"], ["encontro", "Encontros", "wine"]] },
  { id: "estacao", titulo: "Qual estação você prefere?", tipo: "unica", ops: [["verao", "Verão", "sun-medium"], ["inverno", "Inverno", "snowflake"], ["primavera", "Primavera", "flower"], ["todas", "Todas", "calendar"]] },
  { id: "notas", titulo: "Quais notas você mais gosta?", sub: "Escolha quantas quiser.", tipo: "multipla", ops: [["floral", "Flores", "flower-2"], ["frutado", "Frutas", "cherry"], ["gourmand", "Baunilha e doces", "candy"], ["amadeirado", "Madeiras", "trees"], ["cítrico", "Cítricos", "citrus"], ["oriental/âmbar", "Especiarias e âmbar", "flame"]] },
  { id: "intensidade", titulo: "Qual intensidade você deseja?", tipo: "unica", ops: [["suave", "Suave e próxima da pele", "feather"], ["moderada", "Equilibrada", "waves"], ["intensa", "Marcante e duradoura", "zap"]] },
  { id: "preco", titulo: "Qual faixa de preço?", tipo: "unica", ops: [["150", "Até R$ 150", "wallet"], ["400", "Até R$ 400", "wallet"], ["9999", "Sem limite", "gem"]] }
];

document.addEventListener("DOMContentLoaded", () => {
  if (document.body.dataset.page !== "quiz") return;
  const resp = {}; let passo = 0;
  const app = document.getElementById("quiz-app");

  const desenhar = () => {
    if (passo >= PERGUNTAS_QUIZ.length) return resultado();
    const q = PERGUNTAS_QUIZ[passo], sel = resp[q.id] || [];
    app.innerHTML = `
      <div class="quiz">
        <div class="quiz__progresso"><span>Pergunta ${passo + 1} de ${PERGUNTAS_QUIZ.length}</span><div class="progresso" role="progressbar" aria-valuemin="0" aria-valuemax="${PERGUNTAS_QUIZ.length}" aria-valuenow="${passo + 1}" aria-label="Progresso do quiz"><span style="width:${((passo + 1) / PERGUNTAS_QUIZ.length) * 100}%"></span></div></div>
        <fieldset class="quiz__pergunta"><legend><h2>${q.titulo}</h2>${q.sub ? `<p class="texto-suave">${q.sub}</p>` : ""}</legend>
          <div class="quiz__ops">${q.ops.map(([v, t, ic]) => `<label class="quiz__op${sel.includes(v) ? " ativa" : ""}"><input type="${q.tipo === "unica" ? "radio" : "checkbox"}" name="${q.id}" value="${v}" ${sel.includes(v) ? "checked" : ""}><span class="quiz__op-icone"><i data-lucide="${ic}"></i></span><span>${t}</span></label>`).join("")}</div>
        </fieldset>
        <div class="quiz__nav"><button class="btn btn-claro" id="q-voltar" ${passo === 0 ? "disabled" : ""}><i data-lucide="arrow-left"></i> Voltar</button><button class="btn btn-primario" id="q-prox">${passo === PERGUNTAS_QUIZ.length - 1 ? "Ver resultado" : "Próxima"} <i data-lucide="arrow-right"></i></button></div>
      </div>`;
    icones();
    app.querySelectorAll("input").forEach(i => i.addEventListener("change", () => {
      resp[q.id] = [...app.querySelectorAll(`input[name="${q.id}"]:checked`)].map(x => x.value);
      app.querySelectorAll(".quiz__op").forEach(l => l.classList.toggle("ativa", l.querySelector("input").checked));
      if (q.tipo === "unica") setTimeout(() => { passo++; desenhar(); }, 250);
    }));
    document.getElementById("q-voltar").addEventListener("click", () => { passo--; desenhar(); });
    document.getElementById("q-prox").addEventListener("click", () => {
      if (!(resp[q.id] || []).length) return toast("Escolha pelo menos uma opção.", "erro");
      passo++; desenhar();
    });
    app.querySelector("input").focus();
  };

  function resultado() {
    const notas = resp.notas || [];
    const familia = notas[0] || "floral";
    const maxPreco = +(resp.preco || ["9999"])[0];
    const intens = { suave: 2, moderada: 3, intensa: 5 }[(resp.intensidade || ["moderada"])[0]];
    const pub = (resp.publico || ["feminino"])[0];
    const recs = getProdutos().filter(p => p.familia && ["perfumes", "body-splash", "kits"].includes(p.categoria) && !produtoEsgotado(p) && precoBase(p).preco <= maxPreco)
      .map(p => ({ p, s: (notas.includes(p.familia) ? 4 : 0) + (p.ocasioes.some(o => (resp.ocasiao || []).includes(o)) ? 2 : 0) + (p.fixacao ? 2 - Math.abs(p.fixacao - intens) * 0.6 : 0) + (pub === "masculino" ? (p.publico !== "feminino" ? 3 : -3) : pub === "unissex" ? (p.publico === "unissex" ? 2 : 0) : p.publico === "masculino" ? -2 : 0) + p.avaliacao / 5 }))
      .sort((a, b) => b.s - a.s).slice(0, 6).map(x => x.p);
    const textos = { floral: "Delicada e romântica, você ama buquês de flores como rosa, peônia e íris.", frutado: "Alegre e vibrante, suas fragrâncias têm frutas suculentas e frescor.", gourmand: "Doce e envolvente, você se encanta por baunilha, caramelo e notas cremosas.", amadeirado: "Elegante e segura, prefere madeiras nobres, vetiver e couro.", "cítrico": "Leve e energizante, ama bergamota, limão e frescor mediterrâneo.", "oriental/âmbar": "Marcante e sensual, adora âmbar, especiarias e fundos quentes." };
    app.innerHTML = `
      <div class="quiz-resultado">
        <div class="quiz-resultado__topo"><p class="pretitulo">Seu resultado</p><h2>Sua família olfativa: <em>${familia}</em></h2><p>${textos[familia] || ""}</p>
          <div class="linha-flex" style="justify-content:center"><button class="btn btn-primario" id="salvar-quiz"><i data-lucide="bookmark"></i> Salvar resultado</button><button class="btn btn-contorno" id="refazer"><i data-lucide="rotate-ccw"></i> Refazer quiz</button><a class="btn btn-claro" href="catalogo.html?familia=${encodeURIComponent(familia)}">Ver todos de ${familia}</a></div></div>
        <h3 class="mt-2">Recomendados para você</h3>
        ${recs.length ? `<div class="grade-produtos grade-produtos--3">${recs.map(p => cardProduto(p, { detalhes: true })).join("")}</div>` : estadoVazio("search-x", "Nenhum produto nessa faixa de preço", "Tente refazer o quiz com uma faixa de preço maior.")}
      </div>`;
    icones();
    document.getElementById("refazer").addEventListener("click", () => { Object.keys(resp).forEach(k => delete resp[k]); passo = 0; desenhar(); });
    document.getElementById("salvar-quiz").addEventListener("click", () => {
      const c = clienteAtual();
      if (!c) { DB.set("quiz_pendente", { familia, notas }); toast("Entre na sua conta para salvar o resultado no seu perfil.", "info"); setTimeout(() => (location.href = "login.html?redirect=perfil-cliente.html%3Ftab%3Dolfativo"), 1200); return; }
      c.perfilOlfativo = Object.assign(c.perfilOlfativo, { quiz: familia, familias: [...new Set([familia, ...notas])], intensidade: (resp.intensidade || [""])[0] });
      salvarCliente(c);
      adicionarEventoJornada({ clienteId: c.id, canal: "site", lojaId: null, tipo: "quiz", descricao: `Fez o quiz de fragrância — resultado: ${familia}.`, detalhes: "Notas: " + notas.join(", ") });
      toast("Resultado salvo no seu perfil olfativo!");
    });
  }
  desenhar();
});
