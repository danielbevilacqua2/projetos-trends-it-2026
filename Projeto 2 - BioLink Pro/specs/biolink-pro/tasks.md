# Plano Executável de Tarefas — BioLink Pro

- [x] **Task 1 — Especificação e Design (SDD):** Consolidar `specs/biolink-pro/requirements.md`, `design.md` e `tasks.md` com cobertura de 100% dos RF, RNF e RI.
  - *Arquivos:* `specs/biolink-pro/requirements.md`, `specs/biolink-pro/design.md`, `specs/biolink-pro/tasks.md`
  - *Requisitos:* RF-001..004, RNF-001..004, RI-001..005
  - *Critério de conclusão:* Verificação cruzada 100% alinhada aos 4 links definidos, bloco comentado do 5º botão e rodapé GitHub + LinkedIn.

- [x] **Task 2 — Asset de Avatar Otimizado:** Garantir o avatar vetorial leve e nítido em `assets/avatar-daniel.svg` (< 5 KB).
  - *Arquivos:* `assets/avatar-daniel.svg`
  - *Requisitos:* RF-001, RNF-004
  - *Critério de conclusão:* Arquivo acessível em `./assets/avatar-daniel.svg` pesando < 5 KB.

- [x] **Task 3 — Atualizar `index.html` com os 4 Botões Oficiais + 5º Botão Comentado + Rodapé GitHub/LinkedIn:**
  - *Arquivos:* `index.html`
  - *Requisitos:* RF-001, RF-002, RF-003, RNF-001, RNF-004, RI-001, RI-002, RI-003, RI-004
  - *Detalhes:*
    1. GitHub (`https://github.com/danielbevilacqua2`)
    2. LinkedIn (`https://www.linkedin.com/in/daniel-bevilacqua-649439100/`)
    3. Projetos Trends IT 2026 (`https://github.com/danielbevilacqua2/projetos-trends-it-2026`)
    4. Projetos Oracle ONE (Alura 2024) (`https://github.com/danielbevilacqua2/Projetos-ONE---Oracle-Next-Education-Alura-2024`)
    5. Bloco comentado pronto para ativar futuramente **Atividades Extensionistas**
    6. Rodapé `<footer>` com ícones SVG inline acessíveis (`aria-label`) para **GitHub** e **LinkedIn**
  - *Critério de conclusão:* Todos os 4 botões ativos + 2 ícones no rodapé com `target="_blank" rel="noopener noreferrer"`, bloco comentado presente e zero JS/frameworks/tabelas.

- [x] **Task 4 — Revisar `css/style.css` (Mobile First 320px–1440px, Flexbox e WCAG AA+):**
  - *Arquivos:* `css/style.css`
  - *Requisitos:* RF-001, RF-002, RF-003, RF-004, RNF-002, RNF-003, RI-002, RI-005
  - *Critério de conclusão:* `border-radius: 50%`, `object-fit: cover`, `:root`, Flexbox, estados `:hover`/`:focus-visible`/`:active`, contraste >= 4.5:1 e zero `overflow-x` de `320px` a `1440px`.

- [x] **Task 5 — Atualizar `README.md` com Estrutura, Decisões de Design e Guia de Publicação:**
  - *Arquivos:* `README.md`
  - *Requisitos:* Escopo, RNF-004
  - *Critério de conclusão:* `README.md` documenta estrutura de pastas, decisões de design (paleta, tipografia, Mobile First, acessibilidade, Zero JS) e passo a passo de deploy no GitHub Pages e Vercel.

- [x] **Task 6 — Atualizar Artefatos de QA e Executar Validação Final (Modelo V 50/50):**
  - *Arquivos:* `docs/qa/plano-de-teste.md`, `docs/qa/casos-de-teste.md`, `docs/qa/sumario-testes.md`
  - *Requisitos:* RF-001..004, RNF-001..004, RI-001..005
  - *Critério de conclusão:* 100% dos casos de teste (CT-001..CT-014) aprovados (`PASS`), incluindo verificação dos 4 links exatos, bloco comentado do 5º botão, 2 ícones no rodapé e zero arquivos `.js` na pasta do projeto.
