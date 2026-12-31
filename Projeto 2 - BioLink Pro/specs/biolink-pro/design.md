# Design Técnico — BioLink Pro (O Cartão de Visitas Digital)

## 1. Arquitetura do Módulo
Aplicação estática *single-page* de camada única (**100% HTML5 semântico + CSS3 externo puro com Flexbox**), sem JavaScript, sem frameworks CSS, sem bundler (Vite/React/Node) e sem tabelas de layout. Pronta para publicação direta no **GitHub Pages** ou **Vercel**.

```text
Projeto 2 - BioLink Pro/
├── index.html                  # Documento HTML5 semântico (header, main/nav, footer)
├── css/
│   └── style.css               # Folha de estilo externa (Mobile First, Flexbox, :root)
├── assets/
│   └── avatar-daniel.svg       # Avatar circular otimizado (< 2 KB, vetorial nítido)
├── specs/
│   └── biolink-pro/
│       ├── requirements.md     # Especificação de requisitos (RF, RNF, RI)
│       ├── design.md           # Arquitetura, contratos e decisões de design
│       └── tasks.md            # Plano executável passo a passo
├── docs/
│   └── qa/
│       ├── plano-de-teste.md   # Estratégia QA Modelo V e matriz de rastreabilidade
│       ├── casos-de-teste.md   # Casos de teste 50/50 (RF/RNF + RI)
│       └── sumario-testes.md   # Relatório final de execução e qualidade
└── README.md                   # Estrutura, decisões de design e guia de deploy
```

---

## 2. Contratos de Estrutura e Conteúdo (HTML5 Semântico)

- **Documento:** `<html lang="pt-BR">`, `<meta charset="UTF-8">`, `<meta name="viewport" content="width=device-width, initial-scale=1.0">`, Google Fonts (`Space Grotesk` + `Plus Jakarta Sans`) e `<link rel="stylesheet" href="./css/style.css">`.
- **Acessibilidade de Teclado:** *Skip link* (`<a class="skip-link" href="#links-principais">`) visível ao focar via `Tab`.
- **`<header class="profile">` (RF-001):**
  - Avatar circular (`./assets/avatar-daniel.svg`, `border-radius: 50%`, `object-fit: cover`) com `alt` descritivo.
  - Badge discreto (*Residência Trends IT 2026*), `<h1>` (**Daniel Bevilacqua**), subtítulo de atuação e bio curta.
- **`<main id="links-principais">` + `<nav aria-label="...">` (RF-002, RI-004):**
  - Lista `<ul class="links-list">` contendo os **4 botões principais** (todos com `target="_blank" rel="noopener noreferrer"`):
    1. **GitHub** — `https://github.com/danielbevilacqua2`
    2. **LinkedIn** — `https://www.linkedin.com/in/daniel-bevilacqua-649439100/`
    3. **Projetos Trends IT 2026** — `https://github.com/danielbevilacqua2/projetos-trends-it-2026`
    4. **Projetos Oracle ONE (Alura 2024)** — `https://github.com/danielbevilacqua2/Projetos-ONE---Oracle-Next-Education-Alura-2024`
  - **Bloco comentado pronto para ativação futura:** 5º item `<li>` comentado no HTML para **Atividades Extensionistas**, já seguindo o mesmo contrato visual, ícone SVG e atributos `target="_blank" rel="noopener noreferrer"`.
- **`<footer class="footer">` (RF-003, RI-004):**
  - Navegação de acesso rápido centralizada com Flexbox contendo **ícones SVG inline** acessíveis (`aria-label`, `target="_blank" rel="noopener noreferrer"`):
    - **GitHub** (`https://github.com/danielbevilacqua2`)
    - **LinkedIn** (`https://www.linkedin.com/in/daniel-bevilacqua-649439100/`)
  - Assinatura discreta de autoria.

---

## 3. Decisões de Design Visual, Flexbox e Responsividade (RF-004, RNF-002, RNF-003, RI-005)

- **Paleta Autoral (`:root`):** Tema *Deep Slate & Emerald/Cyan* com contraste WCAG AA+ (> 17:1 no texto principal, > 10:1 no secundário, > 9.5:1 no destaque e > 6.9:1 no rodapé).
- **Tipografia:** `Space Grotesk` (títulos) e `Plus Jakarta Sans` (corpo/botões) via Google Fonts com *fallbacks* nativos (`system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`).
- **Layout 100% Flexbox:** Centralização vertical/horizontal da página (`body`), cartão (`.card`), cabeçalho (`.profile`), lista de botões (`.links-list`), conteúdo interno dos botões (`.link-btn`) e rodapé (`.footer`, `.quick-contacts`).
- **Mobile First Real (`320px` a `1440px`):**
  - Proteções estruturais contra scroll horizontal: `box-sizing: border-box`, `overflow-x: clip`, `min-width: 0` em containers flex e `overflow-wrap: anywhere` nos textos.
  - Breakpoints progressivos em `min-width: 480px` e `min-width: 768px`, mantendo largura máxima legível do cartão (`max-width: 480px`) mesmo em telas `1440px+`.
- **Clicabilidade Sem Hover (Mobile Touch):**
  - Botões com superfície contrastada, borda definida, elevação/sombra, ícone à esquerda, seta direcional `↗` à direita e altura mínima de `60px` (`44px × 44px` nos ícones do rodapé).
  - Feedback visual suave em `:hover`, `:focus-visible` (anel de foco de alto contraste) e `:active`, respeitando `@media (prefers-reduced-motion: reduce)`.

---

## 4. Estratégia de Testabilidade e QA (Modelo V)
- Como **RI-001** proíbe qualquer arquivo `.js` no projeto, a validação automatizada é executada por script externo (fora do diretório do projeto), cobrindo 100% dos requisitos pela **Regra 50/50**:
  - **Positivos (RF/RNF):** semântica HTML5, avatar circular, 4 botões exatos + bloco comentado do 5º botão, rodapé com SVGs GitHub/LinkedIn e `aria-label`, `:root`, Google Fonts, Flexbox, contraste WCAG AA e caminhos relativos.
  - **Negativos (RI-001 a RI-005):** zero `.js`/`<script>`/`on*=`, zero frameworks CSS, zero `<table>`, 100% dos links externos com `target="_blank" rel="noopener noreferrer"` e proteções anti-overflow de `320px` a `1440px`.
