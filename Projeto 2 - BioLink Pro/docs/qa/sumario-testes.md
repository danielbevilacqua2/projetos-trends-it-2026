# Sumário de Testes e Encerramento de QA (`/qa-sdd`) — BioLink Pro

**Data da Execução:** 31/12/2026  
**Escopo Validado:** `index.html`, `css/style.css`, `assets/avatar-daniel.svg`, `README.md` e `specs/biolink-pro/`  
**Abordagem:** QA Modelo V + Regra 50/50 (Requisitos Funcionais, Não Funcionais e Inversos)

---

## 1. Indicadores de Qualidade

| Métrica | Resultado |
| :--- | :---: |
| **% de Finalização dos Casos de Teste** | **100%** (14 / 14 executados) |
| **Cobertura de Requisitos (RF + RNF + RI)** | **100%** (13 / 13 requisitos mapeados) |
| **Taxa de Aprovação na 1ª Execução** | **100%** (14 PASS / 0 FAIL) |
| **Taxa de Falha na 1ª Execução** | **0%** |
| **Defeitos Abertos / Reabertos** | **0 / 0** (ver `docs/qa/incidentes.md`) |
| **Veredito Final** | **APROVADO PARA DEPLOY (GitHub Pages / Vercel)** |

---

## 2. Evidências de Execução por Caso de Teste

| CT | Requisito | Status | Evidência Verificada |
| :---: | :---: | :---: | :--- |
| CT-001 | RF-001 | PASS | `<header>`, `./assets/avatar-daniel.svg`, `alt` descritivo, `<h1>Daniel Bevilacqua</h1>`, bio, `border-radius: 50%` e `object-fit: cover`. |
| CT-002 | RF-002 | PASS | 4 botões ativos com URLs oficiais (GitHub, LinkedIn, Trends IT 2026, Oracle ONE Alura 2024) + 5º botão comentado (*Atividades Extensionistas*) + `:hover`, `:focus-visible` e `:active`. |
| CT-003 | RF-003 | PASS | 2 ícones SVG inline no `<footer>` (GitHub e LinkedIn), 100% com `aria-label` e centralizados com Flexbox. |
| CT-004 | RF-004 | PASS | `:root`, Google Fonts com fallback `system-ui` e contraste WCAG AA+/AAA (`17.06:1`, `10.76:1`, `9.59:1`, `6.96:1`). |
| CT-005 | RNF-001 | PASS | `lang="pt-BR"`, `<meta name="viewport" content="width=device-width, initial-scale=1.0">` e tags `<header>`, `<main>`, `<nav>`, `<footer>`. |
| CT-006 | RNF-002 | PASS | CSS externo `./css/style.css`, zero `<style>`/`style=` inline, `12` regras `display: flex`/`inline-flex`. |
| CT-007 | RNF-003 | PASS | Mobile First (`@media (min-width: 480px)` e `768px`), `max-width: 480px` e `prefers-reduced-motion`. |
| CT-008 | RNF-004 | PASS | Caminhos 100% relativos válidos (`./css/style.css`, `./assets/avatar-daniel.svg`), avatar = `1,950 B`. |
| CT-009 | RI-001 | PASS | `0` arquivos `.js`/`.ts`, `0` tags `<script>`, `0` manipuladores `on*=` (`onclick`, etc.). |
| CT-010 | RI-002 | PASS | `0` referências a Tailwind, Bootstrap, Bulma ou qualquer framework CSS. |
| CT-011 | RI-003 | PASS | `0` tags `<table>`, `<tr>`, `<td>` ou `<th>`. |
| CT-012 | RI-004 | PASS | `6 / 6` links externos ativos com `target="_blank"` e `rel="noopener noreferrer"`. |
| CT-013 | RI-005 | PASS | `box-sizing: border-box`, `overflow-x: clip`, `min-width: 0` e `overflow-wrap: anywhere` garantindo zero overflow de `320px` a `1440px`. |
| CT-014 | RI-005 | PASS | Botões com borda, sombra, `min-height: 60px`, seta `↗` e estado `:active` para dispositivos sem hover. |

---

## 3. Lições Aprendidas
- Separar a checagem de DOM ativo da checagem de comentários HTML permitiu validar simultaneamente os 4 botões ativos e a presença do 5º botão comentado (*Atividades Extensionistas*) pronto para ativação futura.
- Manter o script de auditoria fora do diretório do projeto garante conformidade estrita com **RI-001 (Zero JavaScript)** no artefato publicado no GitHub Pages ou Vercel.
