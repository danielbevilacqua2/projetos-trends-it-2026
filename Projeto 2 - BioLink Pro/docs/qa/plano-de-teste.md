# Plano de Teste — BioLink Pro (QA Modelo V)

## 1. Objetivo e Escopo
Validar a conformidade integral da página **BioLink Pro** frente aos **Requisitos Funcionais (RF-001 a RF-004)**, **Requisitos Não Funcionais (RNF-001 a RNF-004)** e **Requisitos Inversos (RI-001 a RI-005)** definidos em `specs/biolink-pro/requirements.md`.

## 2. Estratégia de Testes (Regra 50/50)
- **50% Verificação Positiva (O que DEVE fazer):** Estrutura HTML5 semântica, avatar circular otimizado, >= 4 botões interativos estilizados, rodapé com SVGs acessíveis, identidade visual própria com `:root`/Google Fonts, Flexbox e responsividade Mobile First.
- **50% Verificação Negativa / Requisitos Inversos (O que NUNCA pode fazer):** Ausência absoluta de JavaScript (`.js`, `<script>`, `on*=`), ausência de frameworks CSS, ausência de `<table>` para layout, ausência de links externos sem `target="_blank" rel="noopener noreferrer"` e proteção contra scroll horizontal em `320px–430px`.

## 3. Matriz de Rastreabilidade (100% de Cobertura)

| Requisito | Descrição Resumida | Casos de Teste | Tipo |
| :--- | :--- | :--- | :--- |
| **RF-001** | Cabeçalho `<header>` com foto circular, `alt`, `<h1>` e bio | CT-001 | Funcional |
| **RF-002** | Lista em `<main>/<nav>` com >= 4 botões clicáveis e estados visuais | CT-002 | Funcional |
| **RF-003** | Rodapé `<footer>` com ícones SVG inline acessíveis (`aria-label`) | CT-003 | Funcional |
| **RF-004** | Tema autoral (`:root`, Google Fonts, bordas/sombras, WCAG AA) | CT-004 | Funcional / Acessibilidade |
| **RNF-001** | HTML5 semântico, `lang="pt-BR"` e `<meta name="viewport">` | CT-005 | Estrutural |
| **RNF-002** | CSS externo (`css/style.css`) com Flexbox | CT-006 | Estrutural |
| **RNF-003** | Responsividade Mobile First (`320px` a desktop) | CT-007 | Responsividade |
| **RNF-004** | Caminhos 100% relativos e assets leves prontos para deploy | CT-008 | Performance / Deploy |
| **RI-001** | Zero JavaScript (`.js`, `<script>`, manipuladores inline) | CT-009 | Inverso (Negativo) |
| **RI-002** | Zero frameworks CSS (Bootstrap, Tailwind, Bulma, etc.) | CT-010 | Inverso (Negativo) |
| **RI-003** | Zero tabelas (`<table>`, `<tr>`, `<td>`) para layout | CT-011 | Inverso (Negativo) |
| **RI-004** | Zero links externos sem `target="_blank"` e `rel="noopener noreferrer"` | CT-012 | Inverso / Segurança |
| **RI-005** | Zero scroll horizontal em `320px–430px` e clicabilidade sem hover | CT-013, CT-014 | Inverso / Mobile |

## 4. Critérios de Entrada e Saída
- **Entrada:** `index.html`, `css/style.css`, `assets/avatar-daniel.svg` e especificações SDD concluídos.
- **Saída (Aprovação):** 100% dos casos de teste (CT-001 a CT-014) com status **PASS**, zero defeitos críticos/altos abertos e zero arquivos `.js` dentro da pasta do projeto.
