# Casos de Teste — BioLink Pro (Regra 50/50)

## Grupo A — Fluxos Principais, Semântica e Qualidade (RF / RNF)

### CT-001 — Cabeçalho de Perfil e Avatar Circular (RF-001)
- **Pré-condição:** `index.html`, `css/style.css` e `assets/avatar-daniel.svg` disponíveis.
- **Passos:** Inspecionar `<header>`, `<img>`, `<h1>` e regras CSS de `.profile__avatar`.
- **Resultado Esperado:** `<header>` exibe `./assets/avatar-daniel.svg`, `alt` descritivo, `<h1>Daniel Bevilacqua</h1>`, bio curta e CSS com `border-radius: 50%` e `object-fit: cover`.

### CT-002 — 4 Botões Principais + 5º Botão Comentado (RF-002)
- **Pré-condição:** `index.html` e `css/style.css` disponíveis.
- **Passos:** Verificar os 4 links ativos dentro de `<main><nav>`, o bloco comentado de **Atividades Extensionistas** e os estados `:hover`, `:focus-visible` e `:active` em `.link-btn`.
- **Resultado Esperado:** 4 botões ativos com as URLs oficiais (GitHub, LinkedIn `daniel-bevilacqua-649439100`, Projetos Trends IT 2026 e Projetos Oracle ONE Alura 2024), 5º botão comentado pronto para ativação futura e transições suaves.

### CT-003 — Rodapé com Ícones SVG Acessíveis (RF-003)
- **Pré-condição:** `index.html` e `css/style.css` disponíveis.
- **Passos:** Inspecionar `<footer>`, seus links e SVGs inline.
- **Resultado Esperado:** `<footer>` contém 2 ícones `<svg>` inline (GitHub e LinkedIn), ambos com `aria-label`, `target="_blank" rel="noopener noreferrer"`, centralização via Flexbox e área de toque `>= 44px`.

### CT-004 — Identidade Visual Própria e Contraste WCAG AA (RF-004)
- **Passos:** Verificar bloco `:root`, Google Fonts com fallback e taxa de contraste WCAG entre texto e fundo.
- **Resultado Esperado:** Variáveis `:root` presentes, Google Fonts com fallback `system-ui` e contraste >= 4.5:1 (AA).

### CT-005 — Semântica HTML5 e Meta Viewport (RNF-001)
- **Passos:** Inspecionar marcação do documento `index.html`.
- **Resultado Esperado:** Presença de `lang="pt-BR"`, `<meta name="viewport" content="width=device-width, initial-scale=1.0">`, `<header>`, `<main>`, `<nav>` e `<footer>`.

### CT-006 — CSS Externo e Flexbox (RNF-002)
- **Passos:** Verificar `<link rel="stylesheet" href="./css/style.css">`, ausência de `<style>`/`style=` inline e uso de `display: flex`.
- **Resultado Esperado:** 100% dos estilos em `css/style.css` com Flexbox.

### CT-007 — Responsividade Mobile First `320px–1440px` (RNF-003)
- **Passos:** Verificar base mobile, media queries `min-width`, `max-width: 480px` do cartão e `prefers-reduced-motion`.
- **Resultado Esperado:** Layout adaptado progressivamente de `320px` a `1440px+` sem deformação.

### CT-008 — Caminhos 100% Relativos e Peso dos Assets (RNF-004)
- **Passos:** Validar existência de `./css/style.css` e `./assets/avatar-daniel.svg`, ausência de caminhos absolutos locais e tamanho do avatar (< 5 KB).
- **Resultado Esperado:** 100% caminhos relativos prontos para GitHub Pages / Vercel e avatar leve (`1,950 B`).

---

## Grupo B — Requisitos Inversos e Cenários Proibidos (RI)

### CT-009 — Proibição Total de JavaScript (RI-001)
- **Passos:** Buscar arquivos `.js`/`.mjs`/`.cjs`/`.ts` no diretório do projeto, tags `<script>` e manipuladores `on*=` (`onclick`, etc.).
- **Resultado Esperado:** `0` arquivos `.js`, `0` tags `<script>` e `0` manipuladores inline.

### CT-010 — Proibição de Frameworks CSS (RI-002)
- **Passos:** Buscar referências a Tailwind, Bootstrap, Bulma, Foundation, Materialize ou Semantic UI no HTML e CSS.
- **Resultado Esperado:** `0` ocorrências de frameworks CSS.

### CT-011 — Proibição de Layout com Tabelas (RI-003)
- **Passos:** Buscar tags `<table>`, `<tr>`, `<td>` e `<th>` em `index.html`.
- **Resultado Esperado:** `0` ocorrências de tags de tabela.

### CT-012 — Nova Aba Segura em Todos os Links Externos (RI-004)
- **Passos:** Inspecionar todos os `<a href="...">` externos ativos (4 botões + 2 ícones no rodapé = 6 links).
- **Resultado Esperado:** `6 / 6` links externos com `target="_blank"` e `rel="noopener noreferrer"`.

### CT-013 — Ausência de Overflow Horizontal `320px–1440px` (RI-005)
- **Passos:** Verificar `box-sizing: border-box`, `overflow-x: clip`, `min-width: 0` e `overflow-wrap: anywhere`.
- **Resultado Esperado:** Todas as proteções contra scroll horizontal ativas.

### CT-014 — Aparência Clicável no Mobile sem Hover (RI-005)
- **Passos:** Validar estilização base de `.link-btn` fora de `:hover`.
- **Resultado Esperado:** Bordas, elevação/sombra, `min-height: 60px`, seta `↗` e feedback `:active`.
