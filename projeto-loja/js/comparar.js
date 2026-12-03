/* =========================================================================
   comparar.js — Comparador de até 3 produtos (seleção salva no LocalStorage)
   Destaca o melhor valor de cada linha (menor preço por ml, maior fixação…).
   ========================================================================= */

document.addEventListener("DOMContentLoaded", () => {
  if (document.body.dataset.page !== "comparar") return;
  renderComparador();
  document.addEventListener("comparar-alterado", renderComparador);
});

function precoPorMl(p) {
  const v = precoBase(p); const n = parseFloat(String(v.rotulo).replace(",", "."));
  return /ml|g/i.test(v.rotulo) && n ? v.preco / n : null;
}

function renderComparador() {
  const alvo = document.getElementById("comparador");
  const prods = getComparar().map(getProdutoPorId).filter(Boolean);
  const adicionar = `<div class="comparar-add"><label for="add-comp" class="rotulo-campo">Adicionar produto</label><select id="add-comp" class="input"><option value="">Escolha um produto…</option>${getProdutos().filter(p => !getComparar().includes(p.id)).map(p => `<option value="${p.id}">${escapeHTML(p.nome)}</option>`).join("")}</select></div>`;
  if (!prods.length) {
    alvo.innerHTML = estadoVazio("columns-3", "Nenhum produto para comparar", "Marque “Comparar” nos cards de produto ou escolha abaixo. Você pode comparar até 3 produtos lado a lado.", `<a class="btn btn-primario" href="categoria.html?cat=perfumes">Ver perfumes</a>`) + `<div class="comparar-add-centro">${adicionar}</div>`;
    ligarAdd(); icones(); return;
  }
  // [rótulo, função valor, função exibição, melhor: "min" | "max" | null]
  const linhas = [
    ["Preço", p => precoBase(p).preco, v => moeda(v), "min"],
    ["Preço por ml/g", precoPorMl, v => (v ? moeda(v) : "—"), "min"],
    ["Volume", p => precoBase(p).rotulo, v => v, null],
    ["Concentração", p => p.concentracao, v => v || "—", null],
    ["Família olfativa", p => p.familia, v => v || "—", null],
    ["Notas", p => (p.notas ? `${p.notas.topo} / ${p.notas.coracao} / ${p.notas.fundo}` : null), v => v || "—", null],
    ["Fixação", p => p.fixacao, v => (v ? `${"●".repeat(v)}${"○".repeat(5 - v)} ${v}/5` : "—"), "max"],
    ["Projeção", p => p.projecao, v => (v ? `${"●".repeat(v)}${"○".repeat(5 - v)} ${v}/5` : "—"), "max"],
    ["Avaliação", p => p.avaliacao, v => `${String(v).replace(".", ",")} ★`, "max"],
    ["Ocasião", p => p.ocasioes.join(", "), v => v || "—", null],
    ["Público", p => p.publico, v => v, null]
  ];
  alvo.innerHTML = `
    <div class="tabela-wrap comparar-wrap">
      <table class="comparar">
        <caption class="sr-only">Comparação de produtos</caption>
        <thead><tr><th scope="col"><span class="sr-only">Característica</span>${prods.length < CONFIG.MAX_COMPARAR ? adicionar : ""}</th>
          ${prods.map(p => `<th scope="col"><div class="comparar__produto"><button class="btn-icone comparar__remover" data-acao="comparar-remover" data-id="${p.id}" aria-label="Remover ${escapeHTML(p.nome)}"><i data-lucide="x"></i></button><a href="produto.html?id=${p.id}"><img src="${imagemProduto(p)}" alt=""></a><span class="card-produto__marca">${escapeHTML(getMarcaPorId(p.marca).nome)}</span><a class="comparar__nome" href="produto.html?id=${p.id}">${escapeHTML(p.nome)}</a>${produtoEsgotado(p) ? `<button class="btn btn-contorno btn-sm" data-acao="avise-me" data-id="${p.id}">Avise-me</button>` : `<button class="btn btn-primario btn-sm" data-acao="comprar" data-id="${p.id}"><i data-lucide="shopping-cart"></i> Comprar</button>`}</div></th>`).join("")}
        </tr></thead>
        <tbody>${linhas.map(([rot, fn, fmt, melhor]) => {
          const vals = prods.map(fn);
          const nums = vals.filter(v => typeof v === "number");
          const alvoV = melhor && nums.length > 1 ? (melhor === "min" ? Math.min(...nums) : Math.max(...nums)) : null;
          return `<tr><th scope="row">${rot}</th>${vals.map(v => `<td class="${alvoV !== null && v === alvoV ? "melhor" : ""}">${escapeHTML(fmt(v))}${alvoV !== null && v === alvoV ? ` <span class="badge badge--dourado">${melhor === "min" ? "Melhor valor" : "Maior"}</span>` : ""}</td>`).join("")}</tr>`;
        }).join("")}</tbody>
      </table>
    </div>
    <div class="linha-flex mt-1"><button class="btn btn-claro btn-sm" data-acao="comparar-limpar"><i data-lucide="trash-2"></i> Limpar comparação</button><span class="texto-suave">A seleção fica salva enquanto você navega.</span></div>`;
  ligarAdd(); icones();
}
function ligarAdd() {
  const s = document.getElementById("add-comp");
  if (s) s.addEventListener("change", () => { if (s.value && alternarComparar(s.value)) renderComparador(); });
}
