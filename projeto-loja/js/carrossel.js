/* =========================================================================
   carrossel.js — Carrosséis em JavaScript puro (sem bibliotecas)
   • Hero: troca automática, indicadores com progresso, setas, pausar/
     reproduzir, pausa no hover/foco, deslizar com o dedo e respeito a
     prefers-reduced-motion.
   • Carrosséis horizontais: setas que rolam o trilho, swipe nativo.
   ========================================================================= */

const MOVIMENTO_REDUZIDO = matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Monta o HTML do hero a partir dos banners cadastrados no painel admin */
function renderHero(alvo) {
  const banners = getBanners();
  if (!banners.length) { alvo.innerHTML = ""; return; }
  const selos = `<ul class="hero__selos"><li><i data-lucide="badge-check"></i>100% original</li><li><i data-lucide="rabbit"></i>Cruelty free</li><li><i data-lucide="shield-plus"></i>Dermatologicamente testado</li></ul>`;
  alvo.innerHTML = `
  <section class="hero" aria-roledescription="carrossel" aria-label="Destaques da loja">
    <div class="hero__slides" aria-live="off">
      ${banners.map((b, i) => {
        const prods = (b.produtos || []).map(getProdutoPorId).filter(Boolean);
        return `<div class="hero__slide hero__slide--${b.estilo}${i === 0 ? " ativo" : ""}" role="group" aria-roledescription="slide" aria-label="${i + 1} de ${banners.length}" ${i === 0 ? "" : 'aria-hidden="true"'}>
          <div class="hero__decor" aria-hidden="true"></div>
          <div class="container hero__inner">
            <div class="hero__texto">
              <p class="hero__pre">${escapeHTML(CONFIG.BRAND_NAME)} <span>|</span> ${escapeHTML(b.pretitulo)}</p>
              <h2 class="hero__titulo">${escapeHTML(b.titulo).replace(/\n/g, "<br>")}</h2>
              <p class="hero__desc">${escapeHTML(b.texto)}</p>
              <div class="hero__botoes">
                <a class="btn ${b.estilo === "vinho" ? "btn-secundario" : "btn-primario"} btn-lg" href="${url(b.link)}" ${i === 0 ? "" : 'tabindex="-1"'}>${escapeHTML(b.botao)}</a>
                ${b.botao2 ? `<a class="btn ${b.estilo === "vinho" ? "btn-contorno-claro" : "btn-contorno"} btn-lg" href="${url(b.link2)}" ${i === 0 ? "" : 'tabindex="-1"'}>${escapeHTML(b.botao2)}</a>` : ""}
              </div>
              ${b.estilo === "claro" ? selos : ""}
            </div>
            <div class="hero__produtos hero__produtos--${prods.length}" aria-hidden="true">
              ${prods.map((p, k) => `<figure class="hero__produto hero__produto--${k + 1}"><img src="${imagemProduto(p, { transparente: true })}" alt=""><span class="hero__pedestal"></span></figure>`).join("")}
            </div>
          </div>
        </div>`;
      }).join("")}
    </div>
    <button class="hero__seta hero__seta--ant" aria-label="Slide anterior"><i data-lucide="chevron-left"></i></button>
    <button class="hero__seta hero__seta--prox" aria-label="Próximo slide"><i data-lucide="chevron-right"></i></button>
    <div class="hero__controles">
      <div class="hero__indicadores" role="tablist" aria-label="Escolher slide">
        ${banners.map((b, i) => `<button role="tab" class="hero__indicador${i === 0 ? " ativo" : ""}" aria-selected="${i === 0}" aria-label="Ir para o slide ${i + 1}: ${escapeHTML(b.titulo.replace(/\n/g, " "))}"><span></span></button>`).join("")}
      </div>
      <button class="hero__pausa" aria-label="Pausar apresentação automática" aria-pressed="false"><i data-lucide="pause"></i></button>
    </div>
  </section>`;
  icones();
  iniciarHero(alvo.querySelector(".hero"));
}

function iniciarHero(hero) {
  if (!hero) return;
  const slides = [...hero.querySelectorAll(".hero__slide")];
  const inds = [...hero.querySelectorAll(".hero__indicador")];
  const btnPausa = hero.querySelector(".hero__pausa");
  const INTERVALO = 5500;
  let atual = 0, timer = null, pausadoUsuario = MOVIMENTO_REDUZIDO, pausadoHover = false;

  const ir = n => {
    atual = (n + slides.length) % slides.length;
    slides.forEach((s, i) => {
      const ativo = i === atual;
      s.classList.toggle("ativo", ativo);
      s.toggleAttribute("aria-hidden", !ativo);
      s.querySelectorAll("a").forEach(a => (ativo ? a.removeAttribute("tabindex") : a.setAttribute("tabindex", "-1")));
    });
    inds.forEach((b, i) => { b.classList.toggle("ativo", i === atual); b.setAttribute("aria-selected", i === atual); b.classList.remove("rodando"); });
    reiniciar();
  };
  const rodando = () => !pausadoUsuario && !pausadoHover;
  function reiniciar() {
    clearTimeout(timer);
    inds.forEach(b => b.classList.remove("rodando"));
    if (!rodando()) return;
    void inds[atual].offsetWidth; // reinicia a animação da barra de progresso
    inds[atual].classList.add("rodando");
    inds[atual].style.setProperty("--duracao", INTERVALO + "ms");
    timer = setTimeout(() => ir(atual + 1), INTERVALO);
  }
  const atualizarPausa = () => {
    btnPausa.setAttribute("aria-pressed", pausadoUsuario);
    btnPausa.setAttribute("aria-label", pausadoUsuario ? "Reproduzir apresentação automática" : "Pausar apresentação automática");
    btnPausa.innerHTML = `<i data-lucide="${pausadoUsuario ? "play" : "pause"}"></i>`;
    icones();
  };

  hero.querySelector(".hero__seta--ant").addEventListener("click", () => ir(atual - 1));
  hero.querySelector(".hero__seta--prox").addEventListener("click", () => ir(atual + 1));
  inds.forEach((b, i) => b.addEventListener("click", () => ir(i)));
  btnPausa.addEventListener("click", () => { pausadoUsuario = !pausadoUsuario; atualizarPausa(); reiniciar(); });
  // Pausa ao passar o mouse ou focar com o teclado
  hero.addEventListener("mouseenter", () => { pausadoHover = true; reiniciar(); });
  hero.addEventListener("mouseleave", () => { pausadoHover = false; reiniciar(); });
  hero.addEventListener("focusin", () => { pausadoHover = true; reiniciar(); });
  hero.addEventListener("focusout", e => { if (!hero.contains(e.relatedTarget)) { pausadoHover = false; reiniciar(); } });
  hero.addEventListener("keydown", e => { if (e.key === "ArrowLeft") ir(atual - 1); if (e.key === "ArrowRight") ir(atual + 1); });
  // Deslizar com o dedo
  let x0 = null;
  hero.addEventListener("touchstart", e => (x0 = e.touches[0].clientX), { passive: true });
  hero.addEventListener("touchend", e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 45) ir(atual + (dx < 0 ? 1 : -1));
    x0 = null;
  });
  // Pausa quando a aba não está visível
  document.addEventListener("visibilitychange", () => { pausadoHover = document.hidden; reiniciar(); });
  atualizarPausa();
  reiniciar();
}

/**
 * Carrosséis horizontais: <div class="carrossel" id="x"><div class="carrossel__trilho">…</div></div>
 * Setas: <button data-carrossel="x" data-dir="-1|1">
 */
function iniciarCarrosseis(escopo = document) {
  escopo.querySelectorAll(".carrossel").forEach(c => {
    const trilho = c.querySelector(".carrossel__trilho"); if (!trilho || c.dataset.pronto) return;
    c.dataset.pronto = "1";
    const setas = document.querySelectorAll(`[data-carrossel="${c.id}"]`);
    const atualizar = () => {
      const max = trilho.scrollWidth - trilho.clientWidth - 4;
      setas.forEach(s => (s.disabled = +s.dataset.dir < 0 ? trilho.scrollLeft <= 4 : trilho.scrollLeft >= max));
    };
    setas.forEach(s => s.addEventListener("click", () => {
      trilho.scrollBy({ left: +s.dataset.dir * trilho.clientWidth * 0.9, behavior: MOVIMENTO_REDUZIDO ? "auto" : "smooth" });
    }));
    trilho.addEventListener("scroll", () => requestAnimationFrame(atualizar), { passive: true });
    window.addEventListener("resize", atualizar);
    atualizar();
  });
}
