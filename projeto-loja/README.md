# [NOME DA MARCA — AINDA EM DEFINIÇÃO] — Plataforma de perfumes e cosméticos

Protótipo funcional de frontend (HTML5 + CSS3 + JavaScript puro) com vitrine pública, sacola, checkout simulado e três ambientes internos: **Cliente**, **Atendente (consultora de beleza)** e **Administrador**.

> *Sua essência, sua assinatura.* (slogan provisório)

Todos os dados são **fictícios** e ficam salvos apenas no navegador (LocalStorage). Nenhum dado real de cliente ou de pagamento é coletado.

---

## Como abrir

**Opção 1: abrir direto.** Dê dois cliques em `index.html`. Funciona sem servidor.

**Opção 2: servidor local (recomendado).**

```powershell
npx http-server projeto-loja -p 5510
```

Depois acesse `http://localhost:5510`. Também funciona com a extensão *Live Server* do VS Code.

> Ícones (Lucide), fontes (Google Fonts) e gráficos (Chart.js) são carregados por CDN, então é preciso ter internet para vê-los. Sem conexão, o site continua funcionando, mas sem os ícones e os gráficos.

---

## Logins de demonstração

Na tela **Entrar** (`pages/login.html`) há botões **"Entrar como Cliente / Atendente / Administrador"**. Também dá para entrar pelo formulário:

| Perfil | Opção no seletor | E-mail | Senha |
|---|---|---|---|
| Cliente (Maria Oliveira) | Cliente | `maria@demo.com` | `123456` |
| Atendente (Juliana — Loja Centro) | Atendente / equipe | `juliana@demo.com` | `123456` |
| Atendente (Camila — Loja Shopping) | Atendente / equipe | `camila@demo.com` | `123456` |
| Administrador (Renata) | Atendente / equipe | `admin@demo.com` | `123456` |

Outras clientes: `ana@demo.com`, `carla@demo.com`, `patricia@demo.com`… (todas com a senha `123456`). O login também aceita CPF; os CPFs fictícios aparecem mascarados nas fichas.

As páginas internas são protegidas: sem login, ou com o perfil errado, o sistema redireciona para o login.

## Cupons de teste

| Código | Regra | Situação |
|---|---|---|
| `BEMVINDA10` | 10% OFF | válido |
| `FRETEGRATIS` | frete grátis acima de R$ 150 | válido |
| `VANILLA20` | R$ 20 OFF acima de R$ 150 | válido |
| `PRESENTE15` | 15% OFF acima de R$ 250 | válido |
| `ANIVER15` | 15% OFF (aniversário) | válido |
| `NATAL25` | 25% OFF acima de R$ 400 | válido |
| `VERAO10` | — | **expirado** (exemplo de erro) |
| `BLACK30` | — | **inativo** (exemplo de erro) |

CEP para simular frete: qualquer CEP com 8 dígitos (ex.: `01310-100`).

## Restaurar os dados

No **Painel administrativo → Visão geral**, use **"Restaurar dados de demonstração"**. Também dá para limpar o LocalStorage do navegador.

---

## Roteiro sugerido para apresentação (Jornada integrada)

1. Como **visitante**, favorite um body splash e adicione itens à sacola.
2. **Entre como cliente** (Maria): a sacola e os favoritos do visitante passam para a conta. Faça o **quiz** e salve o resultado.
3. **Saia e entre como atendente** (Juliana) → **Buscar cliente** → "Maria" → **Abrir ficha**: favoritos, sacola abandonada, perfil olfativo, compras e a **linha do tempo** por canal e loja.
4. Na ficha, clique em **Novo atendimento** → "Trazer sacola do site" → **Finalizar venda**. O estoque da loja baixa e o registro entra na jornada.
5. Como **administrador**: veja a **Jornada de compra** (diagrama animado passo a passo), a **Auditoria** (cada ficha aberta fica registrada), os **Relatórios** e altere o status de um pedido em **Pedidos**. A cliente vê a mudança em **Meus pedidos**.
6. Cadastre um produto em **Produtos e estoque**: ele aparece na hora na vitrine, no catálogo e na página da marca.

---

## Estrutura

```
projeto-loja/
├── index.html                 vitrine pública
├── pages/                     36 páginas (loja, cliente, atendente e admin)
├── css/
│   ├── style.css              variáveis (:root), reset e componentes globais
│   ├── home.css · catalogo.css · produto.css · carrinho.css · login.css
│   ├── dashboard.css          layout das áreas internas
│   ├── cliente.css · atendente.css · administrador.css
│   └── responsividade.css     tablets e celulares
├── js/
│   ├── config.js              NOME DA MARCA, slogan, frete grátis, parcelas, Pix, pontos…
│   ├── dados.js               dados fictícios + API de dados (getProdutos, criarPedido…)
│   ├── main.js                cabeçalho, rodapé, minicarrinho, modais, toasts, card de produto, painéis
│   ├── auth.js                login demonstrativo e proteção das páginas
│   ├── carrossel.js           hero e carrosséis horizontais (sem bibliotecas)
│   ├── home.js                seções da página inicial  (arquivo adicional)
│   ├── catalogo.js            busca, filtros na URL, categorias, marcas, kits
│   ├── produto.js · comparar.js · carrinho.js · checkout.js · quiz.js
│   ├── institucional.js       amostras, consultoria, lojas e contato  (arquivo adicional)
│   ├── cliente.js · atendente.js · atendimento.js · administrador.js
└── assets/img/                logo.svg (placeholder), banners/, marcas/, produtos/
```

### Decisões técnicas

- **Sem frameworks**: HTML, CSS e JS separados, sem `<style>` nem `<script>` inline e sem atributos `onclick` (as ações usam delegação de eventos com `data-acao`).
- **Componentes gerados por JS**: cabeçalho, rodapé, minicarrinho, card de produto e menus laterais.
- **Pronto para backend**: o acesso a dados fica isolado em `js/dados.js` (`getProdutos()`, `getProdutoPorId()`, `adicionarAoCarrinho()`, `criarPedido()`, `salvarAtendimento()` etc.). Basta trocar o LocalStorage por `fetch()`.
- **Imagens de produto**: enquanto as fotos oficiais não chegam, cada produto recebe uma ilustração SVG gerada a partir do formato (frasco, tubo, pote…) e da cor. Para usar fotos reais, adicione `imagens: ["url-principal", "url-hover"]` ao produto, que passam a ter prioridade.
- **Acessibilidade**: foco visível, navegação por teclado, modais com foco preso, carrossel com botão pausar, indicadores com rótulo e respeito a `prefers-reduced-motion`, labels em todos os campos, áreas de toque ≥ 44px e tabelas que viram cards no celular.
- **LGPD**: banner de cookies com opção de recusar os não essenciais, CPF/telefone/e-mail mascarados, auditoria de acessos às fichas, permissões por perfil (a atendente só vê clientes da própria loja), aviso em dados sensíveis e solicitação de exclusão (demonstrativa).
- **Pagamentos simulados**: Pix (QR ilustrativo), cartão (apenas escolha de parcelas, **sem** número, validade ou CVV) e boleto ilustrativo.

### Como trocar a marca

- **Nome:** `js/config.js` → `BRAND_NAME` (reflete em todas as páginas e títulos).
- **Logo:** substitua `assets/img/logo.svg` (ou aponte `LOGO_IMG` para `assets/img/logo.png`). Para mostrar só a imagem, use `LOGO_COM_TEXTO: false`.
- **Cores e fontes:** variáveis em `css/style.css` (`:root`).
- **Regras comerciais:** em `js/config.js` ou no painel admin → **Configurações**.

---

## Itens AINDA EM DEFINIÇÃO pelo cliente

- [ ] Nome da marca
- [ ] Logo (placeholder em `assets/img/logo.svg`)
- [ ] Slogan (provisório: "Sua essência, sua assinatura.")
- [ ] Tons exatos de vinho, ameixa, rosé e dourado
- [ ] Fonte de títulos (provisória: Cormorant Garamond; textos: Nunito)
- [ ] Fotos oficiais dos produtos e banners
- [ ] Marcas e linhas que serão revendidas, e a autorização de uso de nomes e logos (o protótipo usa marcas fictícias)
- [ ] Endereços, telefones e horários das lojas
- [ ] Número de WhatsApp
- [ ] CNPJ e dados institucionais
- [ ] Valor mínimo para frete grátis, regras de frete e prazos (protótipo: R$ 299, frete simulado)
- [ ] Regras de parcelamento e desconto no Pix (protótipo: até 10x sem juros, parcela mínima de R$ 25, 5% no Pix)
- [ ] Regras e nomes dos níveis de fidelidade (protótipo: Rosé, Bordô e Gold; 1 ponto por R$ 1)
- [ ] Ofertas, cupons e condições comerciais
- [ ] Política de troca e devolução
- [ ] Textos dos benefícios
- [ ] Redes sociais

> Observação: o briefing cita "12x" nos cards e "até 10x" na página do produto. O protótipo usa uma única regra (`PARCELAS_MAX` em `config.js`) em todo o site para evitar informações conflitantes.
