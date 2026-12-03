/* =========================================================================
   dados.js — Camada de dados (simulada com LocalStorage)
   -------------------------------------------------------------------------
   • Todos os dados são FICTÍCIOS e servem apenas para demonstração.
   • O acesso aos dados é isolado em funções (getProdutos, criarPedido...)
     para facilitar a futura troca por chamadas a uma API/backend.
   • Nenhum dado real de cliente ou de pagamento é armazenado.
   ========================================================================= */

/* ---------- Armazenamento ------------------------------------------------ */
const DB = {
  get(chave, padrao = null) {
    try {
      const v = localStorage.getItem(CONFIG.STORAGE_PREFIX + chave);
      return v === null ? padrao : JSON.parse(v);
    } catch (e) { return padrao; }
  },
  set(chave, valor) {
    try { localStorage.setItem(CONFIG.STORAGE_PREFIX + chave, JSON.stringify(valor)); } catch (e) { /* armazenamento indisponível */ }
  },
  remove(chave) { try { localStorage.removeItem(CONFIG.STORAGE_PREFIX + chave); } catch (e) {} }
};

/* ---------- Utilitários -------------------------------------------------- */
function uid(prefixo = "id") { return prefixo + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

/** Data ISO relativa a hoje (dias no passado; negativo = futuro) */
function dt(diasAtras = 0, hora = "10:00") {
  const d = new Date();
  d.setDate(d.getDate() - diasAtras);
  const [h, m] = hora.split(":");
  d.setHours(+h, +m, 0, 0);
  return d.toISOString();
}

/** Gerador pseudoaleatório determinístico (mesma semente = mesmos números) */
function semente(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return function () {
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** Gera um CPF FICTÍCIO matematicamente válido a partir de 9 dígitos */
function gerarCPF(base9) {
  const d = base9.split("").map(Number);
  const calc = (arr, peso) => { const s = arr.reduce((t, n, i) => t + n * (peso - i), 0); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
  d.push(calc(d, 10)); d.push(calc(d, 11));
  return d.join("");
}

/** Validação de CPF (dígitos verificadores) */
function validarCPF(cpf) {
  cpf = String(cpf).replace(/\D/g, "");
  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;
  return gerarCPF(cpf.slice(0, 9)) === cpf;
}

/* =========================================================================
   SEMENTES DE DADOS FICTÍCIOS
   ========================================================================= */

const LOJAS_SEED = [
  { id: "l1", nome: "Loja Centro", tipo: "Loja", endereco: "Rua das Flores, 123 — Centro", cidade: "Cidade/UF", cep: "00000-001", telefone: "(00) 0000-0001", horario: "Seg a Sáb, 9h às 19h", ativo: true, mapa: "#" },
  { id: "l2", nome: "Loja Shopping", tipo: "Loja", endereco: "Shopping Jardins, Piso L2, loja 214", cidade: "Cidade/UF", cep: "00000-002", telefone: "(00) 0000-0002", horario: "Seg a Sáb, 10h às 22h • Dom, 14h às 20h", ativo: true, mapa: "#" },
  { id: "l3", nome: "Quiosque Parque", tipo: "Quiosque", endereco: "Parque Shopping, corredor central", cidade: "Cidade/UF", cep: "00000-003", telefone: "(00) 0000-0003", horario: "Todos os dias, 10h às 22h", ativo: true, mapa: "#" },
  { id: "cd", nome: "Centro de Distribuição", tipo: "Centro de distribuição", endereco: "Av. Industrial, 900 — Distrito Empresarial", cidade: "Cidade/UF", cep: "00000-004", telefone: "(00) 0000-0004", horario: "Seg a Sex, 8h às 18h", ativo: true, mapa: "#" }
];

const MARCAS_SEED = [
  { id: "maison-aurelie", nome: "Maison Aurélie", sigla: "MA", origem: "Importado • França", tipo: "importado", descricao: "Alta perfumaria francesa com florais sofisticados e ambarados de assinatura marcante.", linhas: ["Rose Velvet", "Amber Night", "Iris Poudré"] },
  { id: "doux-velours", nome: "Doux Velours", sigla: "DV", origem: "Importado • EUA", tipo: "importado", descricao: "Body splashes e loções perfumadas com notas doces, frutadas e muito femininas.", linhas: ["Vanilla Dream", "Coconut Kiss", "Love Charm"] },
  { id: "bloom-co", nome: "Bloom & Co.", sigla: "B&C", origem: "Importado • EUA", tipo: "importado", descricao: "Névoas corporais leves e alegres inspiradas em jardins floridos.", linhas: ["Pink Peony", "Citrus Sun", "Cherry Blossom"] },
  { id: "sugar-grove", nome: "Sugar Grove", sigla: "SG", origem: "Importado • EUA", tipo: "importado", descricao: "Esfoliantes de açúcar e manteigas corporais com óleos nutritivos e perfume irresistível.", linhas: ["Moroccan Rose", "Coco Colada", "Vanilla Sugar"] },
  { id: "saint-ambre", nome: "Saint Ambre", sigla: "SA", origem: "Importado • Itália", tipo: "importado", descricao: "Perfumaria italiana unissex e masculina, com madeiras nobres e cítricos mediterrâneos.", linhas: ["Noir Absolu", "Bergamota Fresca", "Oud Royal"] },
  { id: "terra-nobre", nome: "Terra Nobre", sigla: "TN", origem: "Nacional • Brasil", tipo: "nacional", descricao: "Beleza brasileira, vegana e cruelty free, com ativos da nossa biodiversidade.", linhas: ["Pure Glow", "Flor de Maracujá", "Cacau & Castanha"] },
  { id: "atelier-rose", nome: "Atelier Rosé", sigla: "AR", origem: "Nacional • Brasil", tipo: "nacional", descricao: "Maquiagem de acabamento aveludado e acessórios delicados para o dia a dia.", linhas: ["Velvet Lips", "Soft Glow", "Essentials"] }
];

const CATEGORIAS_SEED = [
  { id: "perfumes", nome: "Perfumes", icone: "sparkles", subtitulo: "assinaturas que ficam na memória", descricao: "Eau de Parfum, Eau de Toilette e extratos importados e nacionais para todas as ocasiões.", subcategorias: ["Eau de Parfum", "Eau de Toilette", "Parfum", "Colônia"] },
  { id: "body-splash", nome: "Body Splash", icone: "droplets", subtitulo: "leveza para o dia todo", descricao: "Névoas perfumadas para refrescar e perfumar o corpo a qualquer hora.", subcategorias: ["Floral", "Frutado", "Gourmand", "Cítrico"] },
  { id: "hidratantes", nome: "Hidratantes", icone: "droplet", subtitulo: "pele macia e perfumada", descricao: "Loções, cremes de mãos e óleos que hidratam e prolongam a fragrância.", subcategorias: ["Loção corporal", "Creme para mãos", "Óleo corporal"] },
  { id: "cremes-manteigas", nome: "Cremes e Manteigas", icone: "hand-heart", subtitulo: "nutrição intensa", descricao: "Manteigas e cremes corporais de textura rica para peles que pedem cuidado extra.", subcategorias: ["Manteiga corporal", "Creme corporal"] },
  { id: "esfoliantes", nome: "Esfoliantes", icone: "bath", subtitulo: "o ritual do banho", descricao: "Esfoliantes de açúcar e sal e géis de banho para renovar a pele.", subcategorias: ["Esfoliante de açúcar", "Esfoliante de sal", "Gel de banho"] },
  { id: "skincare", nome: "Skincare", icone: "flower-2", subtitulo: "cuidado diário para o rosto", descricao: "Séruns, hidratantes, limpeza e proteção para todos os tipos de pele.", subcategorias: ["Sérum", "Hidratante facial", "Limpeza", "Proteção solar"] },
  { id: "maquiagem", nome: "Maquiagem", icone: "palette", subtitulo: "acabamento aveludado", descricao: "Lábios, rosto e iluminação com cores pensadas para realçar.", subcategorias: ["Lábios", "Rosto"] },
  { id: "kits", nome: "Kits e Presentes", icone: "gift", subtitulo: "para presentear com carinho", descricao: "Kits prontos com embalagem especial e a opção de montar o seu.", subcategorias: ["Kit da linha", "Kit presente"] },
  { id: "acessorios", nome: "Acessórios", icone: "shopping-bag", subtitulo: "detalhes que completam", descricao: "Bolsas, nécessaires e acessórios de banho.", subcategorias: ["Bolsas e nécessaires", "Acessórios de banho"] }
];

/* ---- Textos padrão por categoria (descrição gerada a partir dos atributos) */
const TEXTOS_CATEGORIA = {
  perfumes: {
    uso: "Aplique nos pontos de pulsação (pulsos, pescoço e atrás das orelhas) a cerca de 15 cm de distância. Não esfregue a pele após aplicar.",
    ing: "Álcool denatado, parfum (fragrância), água, benzofenona-3, limonene, linalool, citronellol, geraniol."
  },
  "body-splash": {
    uso: "Borrife sobre o corpo e os cabelos sempre que desejar. Para maior duração, aplique após a loção da mesma linha.",
    ing: "Água, álcool denatado, parfum (fragrância), polissorbato 20, glicerina, extrato de aloe vera, limonene, linalool."
  },
  hidratantes: {
    uso: "Aplique sobre a pele limpa, preferencialmente após o banho, massageando até completa absorção.",
    ing: "Água, glicerina, manteiga de karité, óleo de semente de girassol, álcool cetílico, parfum, tocoferol, aloe vera."
  },
  "cremes-manteigas": {
    uso: "Aqueça uma pequena quantidade entre as mãos e espalhe sobre a pele, com atenção a cotovelos, joelhos e pés.",
    ing: "Manteiga de karité, óleo de coco, manteiga de cacau, óleo de semente de uva, parfum, tocoferol."
  },
  esfoliantes: {
    uso: "Com a pele molhada, massageie em movimentos circulares e enxágue. Use de 2 a 3 vezes por semana.",
    ing: "Sacarose, óleo de semente de girassol, manteiga de karité, óleo de amêndoas doces, parfum, tocoferol."
  },
  skincare: {
    uso: "Aplique no rosto limpo e seco, pela manhã e/ou à noite. Evite a área dos olhos. Use protetor solar durante o dia.",
    ing: "Água, glicerina, niacinamida, ácido hialurônico, pantenol, extrato de camomila, alantoína, fenoxietanol."
  },
  maquiagem: {
    uso: "Aplique com os dedos, pincel ou diretamente do aplicador, construindo a intensidade desejada.",
    ing: "Ricinus communis, cera de candelila, mica, óxidos de ferro, tocoferol, parfum (aroma)."
  },
  kits: {
    uso: "Consulte o modo de uso de cada produto do kit. Acompanha embalagem de presente.",
    ing: "Consulte a composição individual de cada item do kit."
  },
  acessorios: {
    uso: "Limpe com pano macio levemente umedecido. Não lavar em máquina.",
    ing: "Material sintético de alta resistência, forro em tecido e metais em tom dourado."
  }
};

const ALVOS_RITUAL = {
  perfumes: ["dia-a-dia"], "body-splash": ["dia-a-dia", "manha"], hidratantes: ["manha", "autocuidado"],
  "cremes-manteigas": ["noite", "autocuidado"], esfoliantes: ["autocuidado"], skincare: ["manha", "noite"],
  maquiagem: ["dia-a-dia"], kits: ["autocuidado"], acessorios: []
};

/**
 * Fábrica de produtos: expande a definição compacta em um objeto completo.
 * v: lista de variações [rótulo, preço, preçoAntigo?, cor?]
 */
function P(o) {
  const marca = MARCAS_SEED.find(m => m.id === o.m);
  const rand = semente(o.id);
  const esgotado = o.esgotado === true;
  const variacoes = o.v.map((v, i) => {
    const estoque = {};
    ["l1", "l2", "l3", "cd"].forEach(l => { estoque[l] = esgotado ? 0 : Math.floor(rand() * (l === "cd" ? 40 : 14)) + (rand() < 0.15 ? 0 : 1); });
    return { id: o.id + "-v" + (i + 1), rotulo: v[0], preco: v[1], precoAntigo: v[2] || null, cor: v[3] || null, estoque };
  });
  const notas = o.notas ? { topo: o.notas[0], coracao: o.notas[1], fundo: o.notas[2] } : null;
  const t = TEXTOS_CATEGORIA[o.c];
  let descricao = o.desc;
  if (!descricao) {
    if (notas && o.c === "perfumes") descricao = `${o.n} é uma fragrância ${o.fam} de ${marca.nome}. Abre com ${notas.topo.toLowerCase()}, revela um coração de ${notas.coracao.toLowerCase()} e assenta sobre ${notas.fundo.toLowerCase()}, deixando um rastro ${o.fix >= 4 ? "marcante e duradouro" : "leve e confortável"}.`;
    else if (notas) descricao = `Fragrância ${o.fam} da linha ${o.l}, com notas de ${notas.topo.toLowerCase()}, ${notas.coracao.toLowerCase()} e ${notas.fundo.toLowerCase()}. Perfuma com delicadeza e deixa a pele com um toque irresistível ao longo do dia.`;
    else descricao = `${o.n} da ${marca.nome}: ${CATEGORIAS_SEED.find(c => c.id === o.c).descricao.toLowerCase()}`;
  }
  const selos = (o.selos || []).slice();
  selos.push(marca.tipo === "importado" ? "importado" : "nacional");
  if (variacoes.some(v => v.precoAntigo)) selos.push("oferta");
  if (o.c === "kits") selos.push("kit");
  return {
    id: o.id,
    sku: "SKU-" + o.id.replace("p", "").padStart(4, "0") + "-" + marca.sigla.replace(/\W/g, ""),
    nome: o.n, marca: o.m, linha: o.l, categoria: o.c, subcategoria: o.s,
    variacoes, tipoVariacao: o.tv || "volume",
    formato: o.f, cor: o.cor, cor2: o.cor2 || null,
    descricao, modoUso: o.uso || t.uso, ingredientes: o.ing || t.ing,
    familia: o.fam || null, notas, concentracao: o.conc || null,
    fixacao: o.fix || null, projecao: o.proj || null,
    ocasioes: o.oc || [], estacoes: o.est || [], publico: o.pub || "feminino",
    tipoPele: o.pele || [], textura: o.tex || null, ativos: o.ativos || [], beneficios: o.ben || [],
    selos: [...new Set(selos)],
    rituais: o.r || ALVOS_RITUAL[o.c],
    itensKit: o.kit || [],
    amostra: !!o.amostra,
    avaliacao: o.av || +(4 + rand()).toFixed(1),
    numAvaliacoes: o.na || Math.floor(rand() * 180) + 12,
    vendidos: o.vend || Math.floor(rand() * 400) + 20,
    vistos: Math.floor(rand() * 4000) + 300,
    favoritados: Math.floor(rand() * 600) + 30,
    destaque: !!o.dest,
    status: "ativo",
    origem: marca.origem, fabricante: marca.nome + " (AINDA EM DEFINIÇÃO)", registro: "AINDA EM DEFINIÇÃO",
    lote: "L" + o.id.toUpperCase() + "-2026", validade: o.val || "2028-08-31",
    criadoEm: dt(o.novo ? Math.floor(rand() * 20) + 1 : Math.floor(rand() * 300) + 60)
  };
}

const PRODUTOS_SEED = [
  /* ---------------- Perfumes ---------------- */
  P({ id: "p1", m: "maison-aurelie", n: "Rose Velvet Eau de Parfum", c: "perfumes", s: "Eau de Parfum", l: "Rose Velvet", v: [["50 ml", 489], ["100 ml", 729]], f: "perfume", cor: "#c98b97", fam: "floral", notas: ["Lichia, Bergamota", "Rosa damascena, Peônia", "Almíscar branco, Baunilha"], conc: "Eau de Parfum", fix: 4, proj: 4, oc: ["noite", "encontro", "inverno"], est: ["Outono", "Inverno"], selos: ["mais-vendido"], av: 4.8, na: 214, vend: 620, amostra: true, dest: true }),
  P({ id: "p2", m: "maison-aurelie", n: "Amber Night Parfum", c: "perfumes", s: "Parfum", l: "Amber Night", v: [["50 ml", 799, 899]], f: "perfume", cor: "#7a2c2c", fam: "oriental/âmbar", notas: ["Açafrão, Pimenta rosa", "Âmbar, Jasmim sambac", "Baunilha, Cumaru, Patchouli"], conc: "Parfum", fix: 5, proj: 5, oc: ["noite", "encontro", "inverno"], est: ["Inverno"], selos: ["edicao-limitada"], av: 4.9, na: 98, amostra: true }),
  P({ id: "p3", m: "maison-aurelie", n: "Iris Poudré Eau de Toilette", c: "perfumes", s: "Eau de Toilette", l: "Iris Poudré", v: [["50 ml", 359], ["100 ml", 529]], f: "perfume", cor: "#cdb8d9", fam: "floral", notas: ["Pera, Mandarina", "Íris, Violeta", "Almíscar, Sândalo"], conc: "Eau de Toilette", fix: 3, proj: 3, oc: ["dia", "trabalho"], est: ["Primavera", "Outono"], selos: ["lancamento"], novo: true, amostra: true }),
  P({ id: "p4", m: "saint-ambre", n: "Noir Absolu Eau de Parfum", c: "perfumes", s: "Eau de Parfum", l: "Noir Absolu", v: [["100 ml", 619]], f: "perfume", cor: "#2b2424", fam: "amadeirado", notas: ["Cardamomo, Grapefruit", "Lavanda, Vetiver", "Couro, Cedro, Âmbar"], conc: "Eau de Parfum", fix: 5, proj: 4, oc: ["noite", "trabalho", "inverno"], est: ["Outono", "Inverno"], pub: "masculino", amostra: true }),
  P({ id: "p5", m: "saint-ambre", n: "Bergamota Fresca Eau de Toilette", c: "perfumes", s: "Eau de Toilette", l: "Bergamota Fresca", v: [["100 ml", 449]], f: "perfume", cor: "#e7d38a", fam: "cítrico", notas: ["Bergamota, Limão siciliano", "Neroli, Manjericão", "Almíscar, Vetiver"], conc: "Eau de Toilette", fix: 3, proj: 3, oc: ["dia", "trabalho", "verao"], est: ["Primavera", "Verão"], pub: "unissex", selos: ["lancamento"], novo: true, amostra: true }),
  P({ id: "p6", m: "saint-ambre", n: "Oud Royal Parfum", c: "perfumes", s: "Parfum", l: "Oud Royal", v: [["75 ml", 899]], f: "perfume", cor: "#5a3a22", fam: "oriental/âmbar", notas: ["Açafrão, Rosa turca", "Oud, Incenso", "Âmbar, Sândalo"], conc: "Parfum", fix: 5, proj: 5, oc: ["noite", "inverno"], est: ["Inverno"], pub: "unissex", selos: ["edicao-limitada"], esgotado: true }),
  P({ id: "p7", m: "terra-nobre", n: "Flor de Maracujá Deo Colônia", c: "perfumes", s: "Colônia", l: "Flor de Maracujá", v: [["100 ml", 159]], f: "perfume", cor: "#f2b56b", fam: "frutado", notas: ["Maracujá, Laranja", "Flor de maracujá, Jasmim", "Almíscar, Madeiras claras"], conc: "Colônia", fix: 2, proj: 2, oc: ["dia", "verao"], est: ["Primavera", "Verão"], selos: ["vegano", "cruelty-free"], amostra: true }),
  P({ id: "p8", m: "bloom-co", n: "Cherry Blossom Eau de Parfum", c: "perfumes", s: "Eau de Parfum", l: "Cherry Blossom", v: [["50 ml", 389]], f: "perfume", cor: "#f0a7b8", fam: "floral", notas: ["Cereja, Framboesa", "Flor de cerejeira, Peônia", "Baunilha, Almíscar"], conc: "Eau de Parfum", fix: 4, proj: 3, oc: ["dia", "encontro"], est: ["Primavera", "Verão"], selos: ["lancamento"], novo: true, amostra: true }),

  /* ---------------- Body Splash ---------------- */
  P({ id: "p9", m: "doux-velours", n: "Body Splash Vanilla Dream", c: "body-splash", s: "Gourmand", l: "Vanilla Dream", v: [["250 ml", 159.99]], f: "spray", cor: "#e8cfa6", fam: "gourmand", notas: ["Chantilly, Pera", "Orquídea de baunilha", "Caramelo, Almíscar"], conc: "Body Splash", fix: 2, proj: 2, oc: ["dia", "encontro", "inverno"], est: ["Outono", "Inverno"], selos: ["mais-vendido"], av: 4.9, na: 512, vend: 980, amostra: true, dest: true }),
  P({ id: "p10", m: "doux-velours", n: "Body Splash Coconut Kiss", c: "body-splash", s: "Frutado", l: "Coconut Kiss", v: [["250 ml", 159.99, 189.9]], f: "spray", cor: "#f1dfbd", fam: "frutado", notas: ["Água de coco, Abacaxi", "Flor de tiaré", "Baunilha, Coco cremoso"], conc: "Body Splash", fix: 2, proj: 2, oc: ["dia", "verao"], est: ["Verão"], av: 4.7, na: 301, vend: 610 }),
  P({ id: "p11", m: "doux-velours", n: "Body Splash Love Charm", c: "body-splash", s: "Floral", l: "Love Charm", v: [["250 ml", 159.99]], f: "spray", cor: "#b9a3d6", fam: "floral", notas: ["Ameixa, Pêssego", "Flor de cerejeira", "Almíscar, Baunilha"], conc: "Body Splash", fix: 2, proj: 3, oc: ["dia", "encontro"], est: ["Primavera"], selos: ["mais-vendido"], vend: 720 }),
  P({ id: "p12", m: "bloom-co", n: "Body Mist Pink Peony", c: "body-splash", s: "Floral", l: "Pink Peony", v: [["236 ml", 139.9]], f: "spray", cor: "#f4b6c2", fam: "floral", notas: ["Lichia, Toranja", "Peônia rosa, Rosa", "Almíscar macio"], conc: "Body Splash", fix: 2, proj: 2, oc: ["dia", "trabalho"], est: ["Primavera", "Verão"], amostra: true }),
  P({ id: "p13", m: "bloom-co", n: "Body Mist Citrus Sun", c: "body-splash", s: "Cítrico", l: "Citrus Sun", v: [["236 ml", 139.9, 159.9]], f: "spray", cor: "#f6d36b", fam: "cítrico", notas: ["Tangerina, Limão", "Flor de laranjeira", "Madeiras claras"], conc: "Body Splash", fix: 1, proj: 2, oc: ["dia", "verao"], est: ["Verão"] }),
  P({ id: "p14", m: "bloom-co", n: "Body Mist Cherry Blossom", c: "body-splash", s: "Floral", l: "Cherry Blossom", v: [["236 ml", 149.9]], f: "spray", cor: "#f2a0b0", fam: "floral", notas: ["Cereja", "Flor de cerejeira", "Baunilha"], conc: "Body Splash", fix: 2, proj: 2, oc: ["dia", "encontro"], est: ["Primavera"], selos: ["lancamento"], novo: true }),
  P({ id: "p15", m: "terra-nobre", n: "Body Splash Cacau & Castanha", c: "body-splash", s: "Gourmand", l: "Cacau & Castanha", v: [["200 ml", 89.9]], f: "spray", cor: "#9b6a4f", fam: "gourmand", notas: ["Castanha-do-pará", "Cacau, Fava tonka", "Baunilha"], conc: "Body Splash", fix: 2, proj: 2, oc: ["dia", "inverno"], est: ["Inverno"], selos: ["vegano", "cruelty-free"] }),

  /* ---------------- Hidratantes ---------------- */
  P({ id: "p16", m: "doux-velours", n: "Loção Hidratante Vanilla Dream", c: "hidratantes", s: "Loção corporal", l: "Vanilla Dream", v: [["236 ml", 119.9]], f: "tubo", cor: "#e8cfa6", fam: "gourmand", notas: ["Chantilly, Pera", "Orquídea de baunilha", "Caramelo, Almíscar"], pele: ["todos", "seca"], tex: "Loção leve", ben: ["Hidratação por 24h", "Perfuma a pele", "Rápida absorção"], selos: ["mais-vendido"], vend: 840, dest: true }),
  P({ id: "p17", m: "doux-velours", n: "Loção Hidratante Coconut Kiss", c: "hidratantes", s: "Loção corporal", l: "Coconut Kiss", v: [["236 ml", 119.9]], f: "tubo", cor: "#f1dfbd", fam: "frutado", notas: ["Água de coco", "Flor de tiaré", "Coco cremoso"], pele: ["todos"], tex: "Loção leve", ben: ["Hidratação por 24h", "Toque seco"] }),
  P({ id: "p18", m: "doux-velours", n: "Loção Hidratante Love Charm", c: "hidratantes", s: "Loção corporal", l: "Love Charm", v: [["236 ml", 119.9]], f: "tubo", cor: "#b9a3d6", fam: "floral", notas: ["Ameixa", "Flor de cerejeira", "Almíscar"], pele: ["todos"], tex: "Loção leve", ben: ["Hidratação por 24h", "Perfuma a pele"] }),
  P({ id: "p19", m: "bloom-co", n: "Creme para Mãos Pink Peony", c: "hidratantes", s: "Creme para mãos", l: "Pink Peony", v: [["50 ml", 59.9]], f: "tubo", cor: "#f4b6c2", fam: "floral", pele: ["seca"], tex: "Creme", ben: ["Mãos macias", "Não deixa oleosidade"], selos: ["cruelty-free"] }),
  P({ id: "p20", m: "maison-aurelie", n: "Óleo Corporal Rose Velvet", c: "hidratantes", s: "Óleo corporal", l: "Rose Velvet", v: [["100 ml", 249]], f: "conta-gotas", cor: "#d9a0a8", fam: "floral", notas: ["Bergamota", "Rosa damascena", "Almíscar"], pele: ["seca", "normal"], tex: "Óleo seco", ativos: ["Óleo de rosa mosqueta", "Vitamina E"], ben: ["Brilho acetinado", "Nutrição"], r: ["noite", "autocuidado"] }),
  P({ id: "p21", m: "terra-nobre", n: "Loção Corporal Flor de Maracujá", c: "hidratantes", s: "Loção corporal", l: "Flor de Maracujá", v: [["400 ml", 69.9]], f: "frasco", cor: "#f2b56b", fam: "frutado", pele: ["todos"], tex: "Loção leve", ben: ["Hidratação por 24h", "Fórmula vegana"], selos: ["vegano", "cruelty-free"] }),

  /* ---------------- Cremes e manteigas ---------------- */
  P({ id: "p22", m: "sugar-grove", n: "Manteiga Corporal Moroccan Rose", c: "cremes-manteigas", s: "Manteiga corporal", l: "Moroccan Rose", v: [["240 g", 129.9]], f: "pote", cor: "#e7a2a6", fam: "floral", pele: ["seca", "muito seca"], tex: "Manteiga densa", ativos: ["Manteiga de karité", "Óleo de rosa"], ben: ["Nutrição profunda", "Pele aveludada"] }),
  P({ id: "p23", m: "sugar-grove", n: "Manteiga Corporal Coco Colada", c: "cremes-manteigas", s: "Manteiga corporal", l: "Coco Colada", v: [["240 g", 129.9, 149.9]], f: "pote", cor: "#f6e7c8", fam: "frutado", pele: ["seca"], tex: "Manteiga densa", ativos: ["Manteiga de karité", "Óleo de coco"], ben: ["Nutrição profunda", "Perfume tropical"] }),
  P({ id: "p24", m: "terra-nobre", n: "Manteiga de Cacau & Castanha", c: "cremes-manteigas", s: "Manteiga corporal", l: "Cacau & Castanha", v: [["200 g", 79.9]], f: "pote", cor: "#9b6a4f", fam: "gourmand", pele: ["muito seca"], tex: "Manteiga", ativos: ["Manteiga de cacau", "Óleo de castanha"], ben: ["Nutrição intensa"], selos: ["vegano", "cruelty-free"] }),
  P({ id: "p25", m: "maison-aurelie", n: "Creme Corporal Amber Night", c: "cremes-manteigas", s: "Creme corporal", l: "Amber Night", v: [["200 ml", 289]], f: "pote", cor: "#7a2c2c", fam: "oriental/âmbar", notas: ["Açafrão", "Âmbar", "Baunilha"], pele: ["todos"], tex: "Creme sedoso", ben: ["Prolonga o perfume", "Pele macia"] }),

  /* ---------------- Esfoliantes e banho ---------------- */
  P({ id: "p26", m: "sugar-grove", n: "Esfoliante de Açúcar Vanilla Sugar", c: "esfoliantes", s: "Esfoliante de açúcar", l: "Vanilla Sugar", v: [["510 g", 149.9]], f: "pote", cor: "#f0dcb4", fam: "gourmand", pele: ["todos"], tex: "Esfoliante de açúcar", ativos: ["Açúcar", "Manteiga de karité"], ben: ["Remove células mortas", "Hidrata enquanto esfolia"], selos: ["mais-vendido"], vend: 760, dest: true }),
  P({ id: "p27", m: "sugar-grove", n: "Esfoliante de Açúcar Moroccan Rose", c: "esfoliantes", s: "Esfoliante de açúcar", l: "Moroccan Rose", v: [["510 g", 149.9]], f: "pote", cor: "#e7a2a6", fam: "floral", pele: ["todos"], tex: "Esfoliante de açúcar", ativos: ["Açúcar", "Óleo de rosa"], ben: ["Pele renovada"] }),
  P({ id: "p28", m: "sugar-grove", n: "Esfoliante de Açúcar Coco Colada", c: "esfoliantes", s: "Esfoliante de açúcar", l: "Coco Colada", v: [["510 g", 149.9]], f: "pote", cor: "#f6e7c8", fam: "frutado", pele: ["todos"], tex: "Esfoliante de açúcar", ativos: ["Açúcar", "Óleo de coco"], ben: ["Pele renovada"] }),
  P({ id: "p29", m: "terra-nobre", n: "Esfoliante de Sal Flor de Maracujá", c: "esfoliantes", s: "Esfoliante de sal", l: "Flor de Maracujá", v: [["300 g", 69.9]], f: "pote", cor: "#f2b56b", fam: "frutado", pele: ["normal", "oleosa"], tex: "Sal marinho", ativos: ["Sal marinho", "Óleo de maracujá"], selos: ["vegano", "cruelty-free"] }),
  P({ id: "p30", m: "doux-velours", n: "Gel de Banho Vanilla Dream", c: "esfoliantes", s: "Gel de banho", l: "Vanilla Dream", v: [["300 ml", 79.9]], f: "frasco", cor: "#e8cfa6", fam: "gourmand", pele: ["todos"], tex: "Gel cremoso", ben: ["Limpeza suave", "Espuma perfumada"], r: ["manha", "autocuidado"] }),

  /* ---------------- Skincare ---------------- */
  P({ id: "p31", m: "terra-nobre", n: "Sérum Vitamina C Pure Glow", c: "skincare", s: "Sérum", l: "Pure Glow", v: [["30 ml", 129.9]], f: "conta-gotas", cor: "#f3c06b", pele: ["todos", "mista"], tex: "Sérum aquoso", ativos: ["Vitamina C 10%", "Ácido hialurônico", "Niacinamida"], ben: ["Uniformiza o tom", "Luminosidade", "Antioxidante"], selos: ["vegano", "cruelty-free"], r: ["manha"] }),
  P({ id: "p32", m: "terra-nobre", n: "Hidratante Facial Pure Glow", c: "skincare", s: "Hidratante facial", l: "Pure Glow", v: [["50 g", 99.9]], f: "pote", cor: "#f6dfc8", pele: ["normal", "seca", "mista"], tex: "Gel-creme", ativos: ["Ácido hialurônico", "Ceramidas"], ben: ["Hidratação 48h", "Fortalece a barreira"], selos: ["vegano", "cruelty-free"], r: ["manha", "noite"] }),
  P({ id: "p33", m: "terra-nobre", n: "Gel de Limpeza Facial Pure Glow", c: "skincare", s: "Limpeza", l: "Pure Glow", v: [["150 ml", 69.9]], f: "frasco", cor: "#d8e6dc", pele: ["oleosa", "mista"], tex: "Gel", ativos: ["Niacinamida", "Extrato de camomila"], ben: ["Limpa sem ressecar", "Controla a oleosidade"], selos: ["vegano", "cruelty-free"], r: ["manha", "noite"] }),
  P({ id: "p34", m: "maison-aurelie", n: "Sérum Noturno Iris Poudré", c: "skincare", s: "Sérum", l: "Iris Poudré", v: [["30 ml", 349]], f: "conta-gotas", cor: "#cdb8d9", pele: ["madura", "seca"], tex: "Sérum oleoso", ativos: ["Retinol encapsulado", "Peptídeos", "Extrato de íris"], ben: ["Firmeza", "Renovação noturna"], selos: ["lancamento"], novo: true, r: ["noite"] }),
  P({ id: "p35", m: "terra-nobre", n: "Protetor Solar Facial FPS 50", c: "skincare", s: "Proteção solar", l: "Pure Glow", v: [["50 g", 89.9]], f: "tubo", cor: "#fbe8d2", pele: ["todos"], tex: "Fluido toque seco", ativos: ["Filtros UVA/UVB", "Vitamina E"], ben: ["FPS 50", "Toque seco", "Sem cor"], selos: ["cruelty-free"], r: ["manha"] }),

  /* ---------------- Maquiagem ---------------- */
  P({ id: "p36", m: "atelier-rose", n: "Batom Velvet Lips", c: "maquiagem", s: "Lábios", l: "Velvet Lips", tv: "cor", v: [["Rosé Nude", 69.9, null, "#c98a83"], ["Bordô Intenso", 69.9, null, "#5B0F1F"], ["Malva", 69.9, null, "#8e5a72"]], f: "batom", cor: "#c98a83", tex: "Matte aveludado", ben: ["Alta pigmentação", "Não resseca"], selos: ["cruelty-free"] }),
  P({ id: "p37", m: "atelier-rose", n: "Paleta Soft Glow", c: "maquiagem", s: "Rosto", l: "Soft Glow", v: [["12 g", 149.9]], f: "paleta", cor: "#e2b3a5", tex: "Pó compacto", ben: ["Blush e iluminador", "Acabamento natural"], selos: ["lancamento", "cruelty-free"], novo: true }),
  P({ id: "p38", m: "atelier-rose", n: "Gloss Labial Soft Glow", c: "maquiagem", s: "Lábios", l: "Soft Glow", tv: "cor", v: [["Cristal", 59.9, null, "#f3d5d5"], ["Rosé", 59.9, null, "#e0a3a8"]], f: "batom", cor: "#e0a3a8", tex: "Gloss", ben: ["Brilho espelhado", "Não pegajoso"] }),
  P({ id: "p39", m: "atelier-rose", n: "Base Líquida Skin Velvet", c: "maquiagem", s: "Rosto", l: "Essentials", tv: "cor", v: [["Clara", 119.9, 139.9, "#f0d2b8"], ["Média", 119.9, 139.9, "#d6a883"], ["Escura", 119.9, 139.9, "#8d5b3e"]], f: "conta-gotas", cor: "#d6a883", pele: ["todos"], tex: "Fluida", ben: ["Cobertura média", "Longa duração"] }),

  /* ---------------- Kits ---------------- */
  P({ id: "p40", m: "doux-velours", n: "Kit Vanilla Dream Splash + Loção", c: "kits", s: "Kit da linha", l: "Vanilla Dream", v: [["Kit 2 itens", 249.9, 279.89]], f: "caixa", cor: "#e8cfa6", fam: "gourmand", kit: ["p9", "p16"], selos: ["mais-vendido"], dest: true }),
  P({ id: "p41", m: "sugar-grove", n: "Kit Ritual Moroccan Rose", c: "kits", s: "Kit da linha", l: "Moroccan Rose", v: [["Kit 2 itens", 249.9, 279.8]], f: "caixa", cor: "#e7a2a6", fam: "floral", kit: ["p27", "p22"] }),
  P({ id: "p42", m: "maison-aurelie", n: "Kit Presente Rose Velvet", c: "kits", s: "Kit presente", l: "Rose Velvet", v: [["EDP 50 ml + Óleo", 649, 738]], f: "caixa", cor: "#c98b97", fam: "floral", kit: ["p1", "p20"], selos: ["edicao-limitada"] }),
  P({ id: "p43", m: "bloom-co", n: "Kit Trio Body Mist Mini", c: "kits", s: "Kit presente", l: "Cherry Blossom", v: [["3 x 75 ml", 159.9]], f: "caixa", cor: "#f2a0b0", fam: "floral", kit: ["p12", "p13", "p14"], selos: ["lancamento"], novo: true }),

  /* ---------------- Acessórios ---------------- */
  P({ id: "p44", m: "atelier-rose", n: "Bolsa Crossbody Rose Quilted", c: "acessorios", s: "Bolsas e nécessaires", l: "Essentials", tv: "cor", v: [["Rosé", 379.99, null, "#d8a7a6"], ["Creme", 379.99, null, "#efe2c8"]], f: "bolsa", cor: "#d8a7a6" }),
  P({ id: "p45", m: "atelier-rose", n: "Nécessaire Biscotti Cream", c: "acessorios", s: "Bolsas e nécessaires", l: "Essentials", v: [["Única", 199.9]], f: "bolsa", cor: "#efe2c8" }),
  P({ id: "p46", m: "atelier-rose", n: "Luva Esfoliante de Banho", c: "acessorios", s: "Acessórios de banho", l: "Essentials", v: [["Única", 49.9]], f: "caixa", cor: "#f3c9cf", esgotado: true })
];

/* ---------- Pessoas (todas fictícias) ----------------------------------- */
const ADMIN_SEED = [{ id: "adm1", nome: "Renata Souza", email: "admin@demo.com", senha: "123456", cargo: "Gerente geral" }];

const ATENDENTES_SEED = [
  { id: "a1", nome: "Juliana Mendes", email: "juliana@demo.com", senha: "123456", cpf: gerarCPF("529982247"), lojaId: "l1", meta: 25000, telefone: "(00) 90000-1001", ativo: true, desde: "2024-03-10" },
  { id: "a2", nome: "Camila Rocha", email: "camila@demo.com", senha: "123456", cpf: gerarCPF("123456789"), lojaId: "l2", meta: 30000, telefone: "(00) 90000-1002", ativo: true, desde: "2023-08-01" },
  { id: "a3", nome: "Beatriz Lima", email: "beatriz@demo.com", senha: "123456", cpf: gerarCPF("987654321"), lojaId: "l1", meta: 20000, telefone: "(00) 90000-1003", ativo: true, desde: "2025-01-15" },
  { id: "a4", nome: "Fernanda Alves", email: "fernanda@demo.com", senha: "123456", cpf: gerarCPF("111444777"), lojaId: "l3", meta: 15000, telefone: "(00) 90000-1004", ativo: true, desde: "2025-06-02" },
  { id: "a5", nome: "Larissa Costa", email: "larissa@demo.com", senha: "123456", cpf: gerarCPF("222333444"), lojaId: "l2", meta: 22000, telefone: "(00) 90000-1005", ativo: false, desde: "2024-11-20" }
];

const end = (rua, bairro) => ({ id: uid("e"), apelido: "Casa", rua, numero: "100", bairro, cidade: "Cidade", uf: "UF", cep: "00000-000", principal: true });

const CLIENTES_SEED = [
  { id: "c1", nome: "Maria Oliveira", email: "maria@demo.com", senha: "123456", cpf: gerarCPF("390533447"), telefone: "(00) 98888-1001", nascimento: "1992-12-14", lojaOrigem: "l1", pontos: 1840, pontosTotais: 2310, favoritos: ["p9", "p1", "p26", "p8"], carrinho: [{ produtoId: "p9", variacaoId: "p9-v1", qtd: 1 }, { produtoId: "p16", variacaoId: "p16-v1", qtd: 1 }], carrinhoAtualizado: dt(3, "21:40"), perfilOlfativo: { familias: ["gourmand", "floral"], notas: ["Baunilha", "Rosa", "Pera"], intensidade: "moderada", quiz: "gourmand" }, tipoPele: "mista", buscas: ["vanilla", "body splash", "kit presente"], contato: { whatsapp: true, email: true, sms: false }, consentimentos: { marketing: true, cookies: true, termos: true }, enderecos: [end("Rua das Acácias", "Jardim Primavera")], observacoes: "Prefere notas doces e baunilhadas. (Fictício) Relatou sensibilidade a fragrâncias com canela.", cadastro: dt(420) },
  { id: "c2", nome: "Ana Souza", email: "ana@demo.com", senha: "123456", cpf: gerarCPF("481516234"), telefone: "(00) 98888-1002", nascimento: "1988-05-03", lojaOrigem: "l2", pontos: 620, pontosTotais: 940, favoritos: ["p3", "p12"], carrinho: [{ produtoId: "p3", variacaoId: "p3-v1", qtd: 1 }], carrinhoAtualizado: dt(5, "13:10"), perfilOlfativo: { familias: ["floral"], notas: ["Íris", "Peônia"], intensidade: "suave", quiz: "floral" }, tipoPele: "seca", buscas: ["iris", "eau de toilette"], contato: { whatsapp: true, email: false, sms: false }, consentimentos: { marketing: true, cookies: true, termos: true }, enderecos: [end("Av. Brasil", "Centro")], observacoes: "", cadastro: dt(300) },
  { id: "c3", nome: "Carla Pereira", email: "carla@demo.com", senha: "123456", cpf: gerarCPF("271828182"), telefone: "(00) 98888-1003", nascimento: "1995-02-21", lojaOrigem: "l1", pontos: 4320, pontosTotais: 5100, favoritos: ["p2", "p25", "p42"], carrinho: [], perfilOlfativo: { familias: ["oriental/âmbar"], notas: ["Âmbar", "Baunilha", "Açafrão"], intensidade: "intensa", quiz: "oriental/âmbar" }, tipoPele: "normal", buscas: ["amber", "parfum"], contato: { whatsapp: true, email: true, sms: true }, consentimentos: { marketing: true, cookies: true, termos: true }, enderecos: [end("Rua Ipê Roxo", "Bela Vista")], observacoes: "Cliente VIP. Gosta de lançamentos importados.", cadastro: dt(700) },
  { id: "c4", nome: "Patrícia Lima", email: "patricia@demo.com", senha: "123456", cpf: gerarCPF("314159265"), telefone: "(00) 98888-1004", nascimento: "1979-09-30", lojaOrigem: "l3", pontos: 210, pontosTotais: 210, favoritos: ["p13"], carrinho: [{ produtoId: "p13", variacaoId: "p13-v1", qtd: 2 }, { produtoId: "p5", variacaoId: "p5-v1", qtd: 1 }], carrinhoAtualizado: dt(2, "18:05"), perfilOlfativo: { familias: ["cítrico"], notas: ["Limão", "Bergamota"], intensidade: "suave", quiz: "cítrico" }, tipoPele: "oleosa", buscas: ["citrus", "presente masculino"], contato: { whatsapp: true, email: true, sms: false }, consentimentos: { marketing: false, cookies: false, termos: true }, enderecos: [end("Rua do Sol", "Vila Nova")], observacoes: "", cadastro: dt(40) },
  { id: "c5", nome: "Fernanda Costa", email: "fernanda.c@demo.com", senha: "123456", cpf: gerarCPF("161803398"), telefone: "(00) 98888-1005", nascimento: "2000-07-11", lojaOrigem: "l2", pontos: 980, pontosTotais: 1600, favoritos: ["p11", "p18", "p36"], carrinho: [], perfilOlfativo: { familias: ["floral", "frutado"], notas: ["Ameixa", "Cereja"], intensidade: "moderada", quiz: "frutado" }, tipoPele: "mista", buscas: ["love charm", "batom"], contato: { whatsapp: false, email: true, sms: false }, consentimentos: { marketing: true, cookies: true, termos: true }, enderecos: [end("Rua das Palmeiras", "Jardim Europa")], observacoes: "", cadastro: dt(260) },
  { id: "c6", nome: "Juliana Ramos", email: "juliana.r@demo.com", senha: "123456", cpf: gerarCPF("577215664"), telefone: "(00) 98888-1006", nascimento: "1990-12-25", lojaOrigem: "l1", pontos: 75, pontosTotais: 75, favoritos: [], carrinho: [{ produtoId: "p31", variacaoId: "p31-v1", qtd: 1 }, { produtoId: "p32", variacaoId: "p32-v1", qtd: 1 }, { produtoId: "p35", variacaoId: "p35-v1", qtd: 1 }], carrinhoAtualizado: dt(1, "22:30"), perfilOlfativo: { familias: [], notas: [], intensidade: "", quiz: null }, tipoPele: "oleosa", buscas: ["vitamina c", "protetor"], contato: { whatsapp: true, email: true, sms: false }, consentimentos: { marketing: true, cookies: true, termos: true }, enderecos: [end("Rua Aurora", "Centro")], observacoes: "", cadastro: dt(15) },
  { id: "c7", nome: "Beatriz Martins", email: "beatriz.m@demo.com", senha: "123456", cpf: gerarCPF("662607015"), telefone: "(00) 98888-1007", nascimento: "1985-04-18", lojaOrigem: "l2", pontos: 2650, pontosTotais: 3200, favoritos: ["p4", "p5"], carrinho: [], perfilOlfativo: { familias: ["amadeirado", "cítrico"], notas: ["Vetiver", "Bergamota"], intensidade: "moderada", quiz: "amadeirado" }, tipoPele: "normal", buscas: ["presente para ele"], contato: { whatsapp: true, email: false, sms: false }, consentimentos: { marketing: true, cookies: true, termos: true }, enderecos: [end("Alameda Santos", "Paraíso")], observacoes: "Compra presentes para o marido (amadeirados).", cadastro: dt(540) },
  { id: "c8", nome: "Larissa Gomes", email: "larissa.g@demo.com", senha: "123456", cpf: gerarCPF("299792458"), telefone: "(00) 98888-1008", nascimento: "1998-01-07", lojaOrigem: "l3", pontos: 340, pontosTotais: 480, favoritos: ["p10", "p23", "p28"], carrinho: [], perfilOlfativo: { familias: ["frutado"], notas: ["Coco", "Abacaxi"], intensidade: "suave", quiz: "frutado" }, tipoPele: "seca", buscas: ["coco"], contato: { whatsapp: true, email: true, sms: true }, consentimentos: { marketing: true, cookies: true, termos: true }, enderecos: [end("Rua Mar Azul", "Praia")], observacoes: "", cadastro: dt(190) },
  { id: "c9", nome: "Camila Ferreira", email: "camila.f@demo.com", senha: "123456", cpf: gerarCPF("602214076"), telefone: "(00) 98888-1009", nascimento: "1993-11-02", lojaOrigem: "l1", pontos: 1520, pontosTotais: 1700, favoritos: ["p37", "p36", "p44"], carrinho: [{ produtoId: "p44", variacaoId: "p44-v1", qtd: 1 }], carrinhoAtualizado: dt(6, "11:00"), perfilOlfativo: { familias: ["floral"], notas: ["Rosa"], intensidade: "moderada", quiz: null }, tipoPele: "normal", buscas: ["bolsa", "paleta"], contato: { whatsapp: true, email: true, sms: false }, consentimentos: { marketing: true, cookies: true, termos: true }, enderecos: [end("Rua Violeta", "Jardins")], observacoes: "", cadastro: dt(350) },
  { id: "c10", nome: "Renata Alves", email: "renata.a@demo.com", senha: "123456", cpf: gerarCPF("141421356"), telefone: "(00) 98888-1010", nascimento: "1982-06-19", lojaOrigem: "l2", pontos: 0, pontosTotais: 0, favoritos: ["p40"], carrinho: [], perfilOlfativo: { familias: ["gourmand"], notas: ["Baunilha"], intensidade: "", quiz: null }, tipoPele: "", buscas: ["kit"], contato: { whatsapp: true, email: false, sms: false }, consentimentos: { marketing: false, cookies: true, termos: true }, enderecos: [end("Rua Jasmim", "Centro")], observacoes: "", cadastro: dt(4) }
];

const CUPONS_SEED = [
  { codigo: "BEMVINDA10", tipo: "percentual", valor: 10, minimo: 0, validade: dt(-120).slice(0, 10), limite: 1000, usos: 312, ativo: true, descricao: "10% OFF na primeira compra" },
  { codigo: "FRETEGRATIS", tipo: "frete", valor: 0, minimo: 150, validade: dt(-60).slice(0, 10), limite: 500, usos: 188, ativo: true, descricao: "Frete grátis acima de R$ 150" },
  { codigo: "VANILLA20", tipo: "valor", valor: 20, minimo: 150, validade: dt(-30).slice(0, 10), limite: 300, usos: 97, ativo: true, descricao: "R$ 20 OFF acima de R$ 150" },
  { codigo: "PRESENTE15", tipo: "percentual", valor: 15, minimo: 250, validade: dt(-25).slice(0, 10), limite: 400, usos: 54, ativo: true, descricao: "15% OFF em compras acima de R$ 250" },
  { codigo: "ANIVER15", tipo: "percentual", valor: 15, minimo: 0, validade: dt(-45).slice(0, 10), limite: 9999, usos: 41, ativo: true, descricao: "Cupom de aniversário" },
  { codigo: "NATAL25", tipo: "percentual", valor: 25, minimo: 400, validade: dt(-23).slice(0, 10), limite: 200, usos: 12, ativo: true, descricao: "25% OFF acima de R$ 400" },
  { codigo: "VERAO10", tipo: "percentual", valor: 10, minimo: 0, validade: dt(30).slice(0, 10), limite: 300, usos: 300, ativo: true, descricao: "Expirado (exemplo de cupom inválido)" },
  { codigo: "BLACK30", tipo: "percentual", valor: 30, minimo: 200, validade: dt(-10).slice(0, 10), limite: 100, usos: 100, ativo: false, descricao: "Inativo (exemplo de cupom desativado)" }
];

const BANNERS_SEED = [
  { id: "b1", ordem: 1, ativo: true, estilo: "vinho", pretitulo: "Fragrâncias importadas e nacionais", titulo: "Sinta-se única,\nseja inesquecível", texto: "Perfumes, body splashes e rituais de autocuidado escolhidos a dedo para você.", botao: "Ver produtos", link: "pages/catalogo.html", botao2: "Descobrir minha fragrância", link2: "pages/quiz-fragrancia.html", produtos: ["p16", "p9", "p26"] },
  { id: "b2", ordem: 2, ativo: true, estilo: "claro", pretitulo: "Nova coleção", titulo: "Seu ritual.\nSua essência.", texto: "Beleza que transforma o dia a dia em um momento só seu.", botao: "Comprar agora", link: "pages/lancamentos.html", botao2: "Rituais de beleza", link2: "pages/catalogo.html?ritual=autocuidado", produtos: ["p34", "p1", "p31", "p37"] },
  { id: "b3", ordem: 3, ativo: true, estilo: "vinho", pretitulo: "Linha Vanilla Dream", titulo: "Doce como\num abraço", texto: "Baunilha, chantilly e caramelo em splash, loção e gel de banho.", botao: "Ver a linha", link: "pages/catalogo.html?q=vanilla", botao2: "Montar meu kit", link2: "pages/kits-presentes.html", produtos: ["p30", "p40", "p16"] },
  { id: "b4", ordem: 4, ativo: true, estilo: "claro", pretitulo: "Kits para presentear", titulo: "Presentes que\nficam na memória", texto: "Kits prontos com embalagem especial e cartão personalizado.", botao: "Ver kits", link: "pages/kits-presentes.html", botao2: "Agendar consultoria", link2: "pages/amostras.html", produtos: ["p42", "p41", "p43"] }
];

/* ---------- Pedidos fictícios ------------------------------------------- */
// [numero, cliente, diasAtrás, itens [[produto, varIndex, qtd]], canal, loja, atendente, pagamento, parcelas, entrega, status]
const PEDIDOS_DEF = [
  [1031, "c3", 58, [["p2", 0, 1]], "loja", "l1", "a1", "cartao", 10, "retirada", "entregue"],
  [1032, "c1", 52, [["p26", 0, 1], ["p22", 0, 1]], "site", "cd", null, "pix", 1, "envio", "entregue"],
  [1033, "c7", 45, [["p4", 0, 1]], "whatsapp", "l2", "a2", "cartao", 6, "retirada", "entregue"],
  [1034, "c5", 40, [["p11", 0, 1], ["p18", 0, 1]], "site", "cd", null, "cartao", 3, "envio", "entregue"],
  [1035, "c2", 35, [["p12", 0, 2]], "instagram", "l2", "a2", "pix", 1, "envio", "entregue"],
  [1036, "c9", 30, [["p37", 0, 1], ["p36", 1, 1]], "loja", "l1", "a3", "dinheiro", 1, "retirada", "entregue"],
  [1037, "c3", 26, [["p25", 0, 1], ["p20", 0, 1]], "loja", "l1", "a1", "cartao", 5, "retirada", "entregue"],
  [1038, "c8", 21, [["p10", 0, 1], ["p23", 0, 1]], "site", "cd", null, "boleto", 1, "envio", "entregue"],
  [1039, "c1", 18, [["p9", 0, 1]], "loja", "l1", "a1", "pix", 1, "retirada", "entregue"],
  [1040, "c7", 12, [["p5", 0, 1], ["p40", 0, 1]], "site", "cd", null, "cartao", 10, "envio", "entregue"],
  [1041, "c5", 8, [["p38", 1, 2]], "loja", "l2", "a2", "cartao", 2, "retirada", "entregue"],
  [1042, "c3", 5, [["p42", 0, 1]], "site", "cd", null, "cartao", 10, "envio", "transito"],
  [1043, "c1", 3, [["p1", 0, 1], ["p20", 0, 1]], "whatsapp", "l2", "a2", "pix", 1, "retirada", "pronto-retirada"],
  [1044, "c9", 1, [["p44", 0, 1]], "site", "cd", null, "cartao", 4, "envio", "separacao"],
  [1045, "c2", 0, [["p3", 1, 1], ["p19", 0, 1]], "site", "cd", null, "pix", 1, "envio", "pago"]
];

const ETAPAS_ENVIO = ["recebido", "pago", "separacao", "enviado", "transito", "entregue"];
const ETAPAS_RETIRADA = ["recebido", "pago", "separacao", "pronto-retirada", "entregue"];

function montarPedidosSeed() {
  return PEDIDOS_DEF.map(d => {
    const [numero, clienteId, dias, itensDef, canal, lojaId, atendenteId, pag, parcelas, entrega, status] = d;
    const itens = itensDef.map(([pid, vi, qtd]) => {
      const p = PRODUTOS_SEED.find(x => x.id === pid); const v = p.variacoes[vi];
      return { produtoId: pid, variacaoId: v.id, nome: p.nome, variacao: v.rotulo, qtd, preco: v.preco };
    });
    const subtotal = +itens.reduce((t, i) => t + i.preco * i.qtd, 0).toFixed(2);
    const frete = entrega === "envio" && subtotal < CONFIG.FRETE_GRATIS_MIN ? 24.9 : 0;
    const desconto = pag === "pix" ? +(subtotal * CONFIG.PIX_DESCONTO).toFixed(2) : 0;
    const etapas = entrega === "envio" ? ETAPAS_ENVIO : ETAPAS_RETIRADA;
    // Vendas em loja com retirada imediata já nascem entregues
    const ate = etapas.indexOf(status);
    const resp = atendenteId ? ATENDENTES_SEED.find(a => a.id === atendenteId).nome : "Sistema";
    const historico = etapas.slice(0, ate + 1).map((e, i) => {
      const dd = new Date(dt(dias, "10:15")); dd.setHours(dd.getHours() + i * (canal === "loja" ? 0.2 : 14));
      return { etapa: e, data: dd.toISOString(), responsavel: i < 2 ? resp : (e === "enviado" || e === "transito" ? "Transportadora (simulada)" : LOJAS_SEED.find(l => l.id === lojaId).nome) };
    });
    return {
      numero, clienteId, data: dt(dias, "10:15"), itens, subtotal, desconto, frete, total: +(subtotal - desconto + frete).toFixed(2),
      pagamento: { tipo: pag, parcelas }, canal, lojaId, atendenteId, entrega: { tipo: entrega, lojaId: entrega === "retirada" ? lojaId : null },
      status, historico, cupom: null, presente: false, pontos: Math.floor(subtotal * CONFIG.PONTOS_POR_REAL)
    };
  });
}

/* ---------- Agenda: consultorias, amostras e retiradas ------------------ */
function montarAgendaSeed() {
  return [
    { id: "ag1", tipo: "consultoria", clienteId: "c2", lojaId: "l1", atendenteId: "a1", data: dt(0).slice(0, 10), hora: "15:00", interesse: "Perfume", status: "agendada", obs: "Busca um floral para o trabalho" },
    { id: "ag2", tipo: "consultoria", clienteId: "c1", lojaId: "l1", atendenteId: "a1", data: dt(-3).slice(0, 10), hora: "11:00", interesse: "Presente", status: "agendada", obs: "Presente de Natal para a mãe" },
    { id: "ag3", tipo: "retirada", clienteId: "c1", lojaId: "l2", atendenteId: "a2", data: dt(0).slice(0, 10), hora: "18:00", interesse: "Pedido #1043", status: "agendada", obs: "" },
    { id: "ag4", tipo: "consultoria", clienteId: "c6", lojaId: "l1", atendenteId: "a3", data: dt(-1).slice(0, 10), hora: "10:30", interesse: "Skincare", status: "agendada", obs: "Pele oleosa, quer rotina simples" },
    { id: "ag5", tipo: "consultoria", clienteId: "c3", lojaId: "l1", atendenteId: "a1", data: dt(20).slice(0, 10), hora: "16:00", interesse: "Perfume", status: "realizada", obs: "Testou 3 orientais" },
    { id: "ag6", tipo: "amostra", clienteId: "c1", lojaId: "l1", atendenteId: null, data: dt(22).slice(0, 10), hora: "—", interesse: "Amostras", produtos: ["p1", "p3", "p8"], entrega: "envio", status: "enviada", obs: "" },
    { id: "ag7", tipo: "amostra", clienteId: "c4", lojaId: "l3", atendenteId: null, data: dt(2).slice(0, 10), hora: "—", interesse: "Amostras", produtos: ["p5", "p7"], entrega: "retirada", status: "solicitada", obs: "" },
    { id: "ag8", tipo: "consultoria", clienteId: "c7", lojaId: "l2", atendenteId: "a2", data: dt(-2).slice(0, 10), hora: "14:00", interesse: "Presente", status: "agendada", obs: "Presente masculino" },
    { id: "ag9", tipo: "retirada", clienteId: "c5", lojaId: "l2", atendenteId: "a2", data: dt(-1).slice(0, 10), hora: "12:00", interesse: "Reserva de produto", status: "agendada", obs: "" },
    { id: "ag10", tipo: "consultoria", clienteId: "c9", lojaId: "l1", atendenteId: "a3", data: dt(0).slice(0, 10), hora: "17:30", interesse: "Maquiagem", status: "agendada", obs: "" }
  ];
}

/* ---------- Jornada (linha do tempo multicanal) -------------------------- */
function montarEventosSeed() {
  const e = (clienteId, dias, hora, canal, lojaId, tipo, descricao, detalhes = "") => ({ id: uid("ev"), clienteId, data: dt(dias, hora), canal, lojaId, tipo, descricao, detalhes });
  return [
    e("c1", 24, "20:10", "instagram", null, "visita", "Viu o Body Splash Vanilla Dream em um post e acessou o site.", "Origem: campanha de stories (simulada)."),
    e("c1", 24, "20:18", "site", null, "quiz", "Fez o quiz de fragrância — resultado: Gourmand.", "Notas preferidas: baunilha, pera e rosa."),
    e("c1", 23, "09:12", "site", null, "amostra", "Solicitou amostras de 3 fragrâncias.", "Rose Velvet EDP, Iris Poudré EDT e Cherry Blossom EDP."),
    e("c1", 18, "15:30", "loja", "l1", "consultoria", "Consultoria com a atendente Juliana; testou 3 fragrâncias.", "Comprou o Body Splash Vanilla Dream (pedido #1039)."),
    e("c1", 6, "21:02", "site", null, "favorito", "Favoritou o Cherry Blossom EDP e o Esfoliante Vanilla Sugar."),
    e("c1", 3, "21:40", "site", null, "carrinho", "Deixou 2 itens na sacola sem finalizar.", "Body Splash Vanilla Dream + Loção Vanilla Dream."),
    e("c1", 3, "11:20", "whatsapp", "l2", "venda", "Pedido #1043 fechado pelo WhatsApp com retirada na Loja Shopping.", "Atendente: Camila Rocha."),
    e("c2", 5, "13:10", "site", null, "carrinho", "Deixou o Iris Poudré EDT na sacola."),
    e("c2", 35, "16:00", "instagram", "l2", "venda", "Comprou 2 Body Mist Pink Peony pelo Direct.", "Pedido #1035."),
    e("c3", 26, "17:00", "loja", "l1", "venda", "Comprou Creme Amber Night e Óleo Rose Velvet.", "Pedido #1037 — atendente Juliana."),
    e("c3", 5, "10:15", "site", null, "venda", "Comprou o Kit Presente Rose Velvet.", "Pedido #1042."),
    e("c4", 2, "18:05", "site", null, "carrinho", "Deixou 3 itens na sacola (Citrus Sun e Bergamota Fresca)."),
    e("c6", 1, "22:30", "site", null, "carrinho", "Montou uma rotina de skincare na sacola e não finalizou."),
    e("c7", 12, "10:15", "site", null, "venda", "Comprou Bergamota Fresca + Kit Vanilla Dream.", "Pedido #1040."),
    e("c9", 6, "11:00", "site", null, "carrinho", "Deixou a Bolsa Crossbody na sacola."),
    e("c9", 1, "10:15", "site", null, "venda", "Comprou a Bolsa Crossbody Rose Quilted.", "Pedido #1044.")
  ];
}

function montarAtendimentosSeed() {
  const a = (id, clienteId, dias, canal, lojaId, atendenteId, itens, status, obs) => {
    const it = itens.map(([pid, q]) => { const p = PRODUTOS_SEED.find(x => x.id === pid); return { produtoId: pid, variacaoId: p.variacoes[0].id, nome: p.nome, variacao: p.variacoes[0].rotulo, qtd: q, preco: p.variacoes[0].preco }; });
    const subtotal = +it.reduce((t, i) => t + i.preco * i.qtd, 0).toFixed(2);
    return { id, clienteId, data: dt(dias, "14:00"), canal, lojaId, atendenteId, itens: it, subtotal, desconto: 0, total: subtotal, pagamento: { tipo: "pix", parcelas: 1 }, entrega: "retirada-imediata", presente: false, amostras: [], observacoes: obs, status };
  };
  return [
    a("at1", "c1", 18, "loja", "l1", "a1", [["p9", 1]], "concluido", "Gostou muito de notas gourmand."),
    a("at2", "c2", 0, "loja", "l1", "a1", [["p3", 1]], "em-atendimento", "Consultoria às 15h."),
    a("at3", "c4", 1, "whatsapp", "l3", "a4", [["p13", 2], ["p5", 1]], "sacola-enviada", "Enviada sacola com os itens abandonados."),
    a("at4", "c6", 1, "instagram", "l1", "a3", [["p31", 1], ["p32", 1]], "novo", "Perguntou sobre rotina para pele oleosa."),
    a("at5", "c7", 2, "telefone", "l2", "a2", [["p4", 1]], "amostra-enviada", "Enviada amostra do Noir Absolu."),
    a("at6", "c10", 3, "loja", "l2", "a2", [["p40", 1]], "nao-convertido", "Achou acima do orçamento."),
    a("at7", "c9", 6, "loja", "l1", "a3", [["p44", 1]], "concluido", ""),
    a("at8", "c5", 8, "loja", "l2", "a2", [["p38", 2]], "concluido", "")
  ];
}

function montarAvaliacoesSeed() {
  const nomes = ["Mariana S.", "Luiza F.", "Tatiane R.", "Gabriela M.", "Aline P.", "Débora C.", "Vanessa L.", "Priscila T."];
  const textos = [
    ["Apaixonada!", "Cheiro maravilhoso e fixação muito boa. Recebo elogios sempre que uso.", 5],
    ["Superou as expectativas", "Chegou bem embalado e com amostra de brinde. Já quero comprar de novo.", 5],
    ["Muito bom", "Perfume delicado, ótimo para o dia a dia. Só gostaria que durasse um pouco mais.", 4],
    ["Produto original", "Comprei com receio, mas é original e a entrega foi rápida.", 5],
    ["Bom custo-benefício", "Gostei bastante, textura agradável e cheiro gostoso.", 4],
    ["Esperava mais", "É bonito, mas achei a fragrância mais suave do que imaginava.", 3]
  ];
  const lista = [];
  PRODUTOS_SEED.forEach(p => {
    const r = semente("av" + p.id); const n = 3 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const t = textos[Math.floor(r() * textos.length)];
      lista.push({ id: uid("av"), produtoId: p.id, nome: nomes[Math.floor(r() * nomes.length)], nota: t[2], titulo: t[0], texto: t[1], data: dt(Math.floor(r() * 120) + 1), verificada: r() > 0.3 });
    }
  });
  return lista;
}

function montarAuditoriaSeed() {
  const l = (dias, hora, usuario, perfil, clienteId, lojaId, operacao) => ({ id: uid("lg"), data: dt(dias, hora), usuario, perfil, clienteId, lojaId, operacao });
  return [
    l(0, "09:12", "Juliana Mendes", "atendente", "c2", "l1", "visualização"),
    l(0, "09:40", "Camila Rocha", "atendente", "c1", "l2", "visualização"),
    l(1, "16:05", "Fernanda Alves", "atendente", "c4", "l3", "envio de sacola"),
    l(1, "17:22", "Beatriz Lima", "atendente", "c6", "l1", "edição"),
    l(2, "10:00", "Renata Souza", "administrador", "c10", "—", "visualização"),
    l(3, "11:20", "Camila Rocha", "atendente", "c1", "l2", "venda"),
    l(3, "11:25", "Camila Rocha", "atendente", "c1", "l2", "edição"),
    l(5, "14:44", "Renata Souza", "administrador", "c8", "—", "exclusão (solicitação LGPD — demonstrativo)"),
    l(6, "15:10", "Beatriz Lima", "atendente", "c9", "l1", "venda"),
    l(8, "12:02", "Camila Rocha", "atendente", "c5", "l2", "venda"),
    l(18, "15:30", "Juliana Mendes", "atendente", "c1", "l1", "venda"),
    l(26, "17:00", "Juliana Mendes", "atendente", "c3", "l1", "venda")
  ];
}

function montarNotificacoesSeed() {
  const n = (para, dias, texto, link = "") => ({ id: uid("nt"), para, data: dt(dias, "09:00"), texto, link, lida: false });
  return [
    n("c1", 0, "Seu pedido #1043 está pronto para retirada na Loja Shopping.", "meus-pedidos.html"),
    n("c1", 1, "Um produto favorito entrou em promoção: Body Splash Coconut Kiss.", "produto.html?id=p10"),
    n("c1", 2, "Seu Esfoliante Vanilla Sugar deve estar acabando — que tal repor?", "produto.html?id=p26"),
    n("c1", 4, "Você tem um cupom de aniversário esperando: ANIVER15.", "fidelidade.html"),
    n("a1", 0, "Cliente Ana Souza chega para a consultoria das 15h.", "agenda.html"),
    n("a1", 0, "Maria Oliveira deixou 2 itens na sacola há 3 dias.", "ficha-cliente.html?id=c1"),
    n("a2", 0, "Pedido #1043 pronto para retirada (Maria Oliveira).", "agenda.html?tab=retiradas"),
    n("a3", 0, "Consultoria de maquiagem às 17h30 (Camila Ferreira).", "agenda.html"),
    n("adm", 0, "3 produtos com estoque baixo na Loja Centro.", "estoque.html"),
    n("adm", 1, "Cupom VERAO10 atingiu o limite de usos.", "cupons.html")
  ];
}

/* =========================================================================
   INICIALIZAÇÃO
   ========================================================================= */
function inicializarDados(forcar = false) {
  if (!forcar && DB.get("versao") === CONFIG.DATA_VERSION) return;
  DB.set("produtos", PRODUTOS_SEED);
  DB.set("marcas", MARCAS_SEED);
  DB.set("categorias", CATEGORIAS_SEED);
  DB.set("lojas", LOJAS_SEED);
  DB.set("admins", ADMIN_SEED);
  DB.set("atendentes", ATENDENTES_SEED);
  DB.set("clientes", CLIENTES_SEED);
  DB.set("cupons", CUPONS_SEED);
  DB.set("banners", BANNERS_SEED);
  DB.set("pedidos", montarPedidosSeed());
  DB.set("agenda", montarAgendaSeed());
  DB.set("eventos", montarEventosSeed());
  DB.set("atendimentos", montarAtendimentosSeed());
  DB.set("avaliacoes", montarAvaliacoesSeed());
  DB.set("auditoria", montarAuditoriaSeed());
  DB.set("notificacoes", montarNotificacoesSeed());
  DB.set("avisos", []);
  DB.set("configLoja", {});
  DB.set("carrinho_visitante", []);
  DB.set("favoritos_visitante", []);
  DB.set("comparar", []);
  DB.set("versao", CONFIG.DATA_VERSION);
}

/** Restaura tudo (botão do painel administrativo). Mantém a sessão atual. */
function restaurarDadosDemo() {
  const sessao = DB.get("sessao");
  inicializarDados(true);
  if (sessao) DB.set("sessao", sessao);
}

inicializarDados();

/* Configurações editáveis pelo administrador sobrescrevem as constantes */
Object.assign(CONFIG, DB.get("configLoja", {}));

/* =========================================================================
   API DE DADOS — substituir por chamadas fetch() na integração com backend
   ========================================================================= */

/* ---- Produtos ---- */
function getProdutos(incluirInativos = false) {
  const lista = DB.get("produtos", []);
  return incluirInativos ? lista : lista.filter(p => p.status === "ativo");
}
function getProdutoPorId(id) { return DB.get("produtos", []).find(p => p.id === id) || null; }
function salvarProduto(prod) {
  const lista = DB.get("produtos", []);
  const i = lista.findIndex(p => p.id === prod.id);
  if (i >= 0) lista[i] = prod; else lista.unshift(prod);
  DB.set("produtos", lista);
  return prod;
}
function excluirProduto(id) { DB.set("produtos", DB.get("produtos", []).filter(p => p.id !== id)); }
function getVariacao(prod, variacaoId) { return prod.variacoes.find(v => v.id === variacaoId) || prod.variacoes[0]; }
/** Menor preço entre as variações */
function precoBase(prod) { return prod.variacoes.reduce((m, v) => (v.preco < m.preco ? v : m), prod.variacoes[0]); }
function estoqueVariacao(v, lojaId = null) {
  if (lojaId) return v.estoque[lojaId] || 0;
  return Object.values(v.estoque).reduce((t, n) => t + n, 0);
}
function estoqueTotal(prod, lojaId = null) { return prod.variacoes.reduce((t, v) => t + estoqueVariacao(v, lojaId), 0); }
function produtoEsgotado(prod) { return estoqueTotal(prod) === 0; }
function baixarEstoque(produtoId, variacaoId, lojaId, qtd) {
  const prod = getProdutoPorId(produtoId); if (!prod) return;
  const v = getVariacao(prod, variacaoId);
  v.estoque[lojaId] = Math.max(0, (v.estoque[lojaId] || 0) - qtd);
  salvarProduto(prod);
}

/* ---- Marcas, categorias, lojas ---- */
function getMarcas() { return DB.get("marcas", []); }
function getMarcaPorId(id) { return getMarcas().find(m => m.id === id) || null; }
function salvarMarca(m) { const l = getMarcas(); const i = l.findIndex(x => x.id === m.id); if (i >= 0) l[i] = m; else l.push(m); DB.set("marcas", l); }
function getCategorias() { return DB.get("categorias", []); }
function getCategoriaPorId(id) { return getCategorias().find(c => c.id === id) || null; }
function salvarCategoria(c) { const l = getCategorias(); const i = l.findIndex(x => x.id === c.id); if (i >= 0) l[i] = c; else l.push(c); DB.set("categorias", l); }
function getLojas(somenteVenda = false) { const l = DB.get("lojas", []); return somenteVenda ? l.filter(x => x.tipo !== "Centro de distribuição") : l; }
function getLojaPorId(id) { return DB.get("lojas", []).find(l => l.id === id) || null; }
function salvarLoja(loja) { const l = DB.get("lojas", []); const i = l.findIndex(x => x.id === loja.id); if (i >= 0) l[i] = loja; else l.push(loja); DB.set("lojas", l); }

/* ---- Pessoas ---- */
function getAtendentes() { return DB.get("atendentes", []); }
function getAtendentePorId(id) { return getAtendentes().find(a => a.id === id) || null; }
function salvarAtendente(a) { const l = getAtendentes(); const i = l.findIndex(x => x.id === a.id); if (i >= 0) l[i] = a; else l.push(a); DB.set("atendentes", l); }
function getAdmins() { return DB.get("admins", []); }
function getClientes() { return DB.get("clientes", []); }
function getClientePorId(id) { return getClientes().find(c => c.id === id) || null; }
function salvarCliente(c) { const l = getClientes(); const i = l.findIndex(x => x.id === c.id); if (i >= 0) l[i] = c; else l.push(c); DB.set("clientes", l); return c; }
/** Pesquisa por CPF, nome, telefone ou e-mail. Se lojaId for informado, restringe às clientes da loja. */
function buscarClientes(termo = "", lojaId = null) {
  const t = termo.toLowerCase().trim(); const dig = t.replace(/\D/g, "");
  return getClientes().filter(c => {
    if (lojaId && c.lojaOrigem !== lojaId && !getPedidos().some(p => p.clienteId === c.id && p.lojaId === lojaId)) return false;
    if (!t) return true;
    return c.nome.toLowerCase().includes(t) || c.email.toLowerCase().includes(t) ||
      (dig.length >= 3 && (c.cpf.includes(dig) || c.telefone.replace(/\D/g, "").includes(dig)));
  });
}
function nivelFidelidade(pontosTotais) {
  let atual = CONFIG.NIVEIS[0], proximo = null;
  CONFIG.NIVEIS.forEach((n, i) => { if (pontosTotais >= n.min) { atual = n; proximo = CONFIG.NIVEIS[i + 1] || null; } });
  const progresso = proximo ? Math.min(100, Math.round(((pontosTotais - atual.min) / (proximo.min - atual.min)) * 100)) : 100;
  return { atual, proximo, progresso };
}

/* ---- Pedidos ---- */
function getPedidos(filtro = {}) {
  let l = DB.get("pedidos", []);
  if (filtro.clienteId) l = l.filter(p => p.clienteId === filtro.clienteId);
  if (filtro.lojaId) l = l.filter(p => p.lojaId === filtro.lojaId);
  if (filtro.atendenteId) l = l.filter(p => p.atendenteId === filtro.atendenteId);
  return l.sort((a, b) => new Date(b.data) - new Date(a.data));
}
function getPedidoPorNumero(n) { return DB.get("pedidos", []).find(p => String(p.numero) === String(n)) || null; }
function salvarPedido(ped) { const l = DB.get("pedidos", []); const i = l.findIndex(x => x.numero === ped.numero); if (i >= 0) l[i] = ped; else l.push(ped); DB.set("pedidos", l); }
/** Cria um pedido (checkout ou venda em loja), baixa o estoque e registra na jornada */
function criarPedido(dados) {
  const lista = DB.get("pedidos", []);
  const numero = Math.max(1045, ...lista.map(p => p.numero)) + 1;
  const agora = new Date().toISOString();
  const pedido = Object.assign({ numero, data: agora, status: "recebido", cupom: null, presente: false, historico: [{ etapa: "recebido", data: agora, responsavel: dados.atendenteId ? getAtendentePorId(dados.atendenteId).nome : "Site" }] }, dados);
  pedido.pontos = Math.floor(pedido.total * CONFIG.PONTOS_POR_REAL);
  if (pedido.pagamento.tipo !== "boleto") { pedido.status = "pago"; pedido.historico.push({ etapa: "pago", data: agora, responsavel: "Pagamento simulado" }); }
  lista.push(pedido); DB.set("pedidos", lista);
  pedido.itens.forEach(i => baixarEstoque(i.produtoId, i.variacaoId, pedido.lojaId || "cd", i.qtd));
  if (pedido.clienteId) {
    const c = getClientePorId(pedido.clienteId);
    if (c) { c.pontos += pedido.pontos; c.pontosTotais += pedido.pontos; salvarCliente(c); }
    adicionarEventoJornada({ clienteId: pedido.clienteId, canal: pedido.canal, lojaId: pedido.lojaId === "cd" ? null : pedido.lojaId, tipo: "venda", descricao: `Pedido #${numero} finalizado (${pedido.itens.length} ${pedido.itens.length > 1 ? "itens" : "item"}).`, detalhes: pedido.itens.map(i => i.nome).join(", ") });
  }
  if (pedido.cupom) { const cs = getCupons(); const cp = cs.find(c => c.codigo === pedido.cupom); if (cp) { cp.usos++; DB.set("cupons", cs); } }
  return pedido;
}

/* ---- Cupons ---- */
function getCupons() { return DB.get("cupons", []); }
function salvarCupom(c) { const l = getCupons(); const i = l.findIndex(x => x.codigo === c.codigo); if (i >= 0) l[i] = c; else l.push(c); DB.set("cupons", l); }
function excluirCupom(codigo) { DB.set("cupons", getCupons().filter(c => c.codigo !== codigo)); }
/** Valida um cupom e devolve { ok, mensagem, cupom } */
function validarCupom(codigo, subtotal) {
  const c = getCupons().find(x => x.codigo === String(codigo).trim().toUpperCase());
  if (!c) return { ok: false, mensagem: "Cupom não encontrado. Confira o código digitado." };
  if (!c.ativo) return { ok: false, mensagem: "Este cupom não está mais ativo." };
  if (new Date(c.validade + "T23:59:59") < new Date()) return { ok: false, mensagem: "Este cupom expirou." };
  if (c.usos >= c.limite) return { ok: false, mensagem: "Este cupom atingiu o limite de usos." };
  if (subtotal < c.minimo) return { ok: false, mensagem: `Válido para compras acima de ${moeda(c.minimo)}.` };
  return { ok: true, mensagem: `Cupom ${c.codigo} aplicado: ${c.descricao}.`, cupom: c };
}

/* ---- Avaliações ---- */
function getAvaliacoes(produtoId) { return DB.get("avaliacoes", []).filter(a => a.produtoId === produtoId).sort((a, b) => new Date(b.data) - new Date(a.data)); }
function salvarAvaliacao(av) {
  const l = DB.get("avaliacoes", []); l.push(av); DB.set("avaliacoes", l);
  const p = getProdutoPorId(av.produtoId);
  if (p) { const todas = l.filter(a => a.produtoId === p.id); p.numAvaliacoes += 1; p.avaliacao = +((p.avaliacao * (p.numAvaliacoes - 1) + av.nota) / p.numAvaliacoes).toFixed(1); salvarProduto(p); }
}

/* ---- Agenda ---- */
function getAgenda(filtro = {}) {
  let l = DB.get("agenda", []);
  if (filtro.clienteId) l = l.filter(a => a.clienteId === filtro.clienteId);
  if (filtro.lojaId) l = l.filter(a => a.lojaId === filtro.lojaId);
  if (filtro.tipo) l = l.filter(a => a.tipo === filtro.tipo);
  return l.sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
}
function salvarAgendamento(ag) { const l = DB.get("agenda", []); const i = l.findIndex(x => x.id === ag.id); if (i >= 0) l[i] = ag; else l.push(ag); DB.set("agenda", l); return ag; }

/* ---- Jornada ---- */
function getEventos(clienteId) { return DB.get("eventos", []).filter(e => !clienteId || e.clienteId === clienteId).sort((a, b) => new Date(b.data) - new Date(a.data)); }
function adicionarEventoJornada(ev) { const l = DB.get("eventos", []); l.push(Object.assign({ id: uid("ev"), data: new Date().toISOString(), detalhes: "" }, ev)); DB.set("eventos", l); }

/* ---- Atendimentos ---- */
function getAtendimentos(filtro = {}) {
  let l = DB.get("atendimentos", []);
  if (filtro.lojaId) l = l.filter(a => a.lojaId === filtro.lojaId);
  if (filtro.atendenteId) l = l.filter(a => a.atendenteId === filtro.atendenteId);
  if (filtro.clienteId) l = l.filter(a => a.clienteId === filtro.clienteId);
  return l.sort((a, b) => new Date(b.data) - new Date(a.data));
}
function salvarAtendimento(at) {
  const l = DB.get("atendimentos", []); const novo = !at.id;
  if (novo) at.id = uid("at");
  const i = l.findIndex(x => x.id === at.id); if (i >= 0) l[i] = at; else l.push(at);
  DB.set("atendimentos", l);
  return at;
}

/* ---- Auditoria e notificações ---- */
function getAuditoria() { return DB.get("auditoria", []).sort((a, b) => new Date(b.data) - new Date(a.data)); }
function registrarAuditoria(operacao, clienteId) {
  const s = DB.get("sessao"); if (!s || s.perfil === "cliente") return;
  const l = DB.get("auditoria", []);
  l.push({ id: uid("lg"), data: new Date().toISOString(), usuario: s.nome, perfil: s.perfil, clienteId, lojaId: s.lojaId || "—", operacao });
  DB.set("auditoria", l);
}
function getNotificacoes(para) { return DB.get("notificacoes", []).filter(n => n.para === para).sort((a, b) => new Date(b.data) - new Date(a.data)); }
function adicionarNotificacao(para, texto, link = "") { const l = DB.get("notificacoes", []); l.push({ id: uid("nt"), para, texto, link, data: new Date().toISOString(), lida: false }); DB.set("notificacoes", l); }
function marcarNotificacoesLidas(para) { DB.set("notificacoes", DB.get("notificacoes", []).map(n => (n.para === para ? Object.assign(n, { lida: true }) : n))); }

/* ---- Banners ---- */
function getBanners(somenteAtivos = true) { const l = DB.get("banners", []).sort((a, b) => a.ordem - b.ordem); return somenteAtivos ? l.filter(b => b.ativo) : l; }
function salvarBanners(lista) { DB.set("banners", lista); }

/* ---- Avise-me ---- */
function salvarAviso(produtoId, contato) { const l = DB.get("avisos", []); l.push({ produtoId, contato, data: new Date().toISOString() }); DB.set("avisos", l); }
