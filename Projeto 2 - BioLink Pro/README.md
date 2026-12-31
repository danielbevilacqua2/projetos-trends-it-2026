# BioLink Pro — O Cartão de Visitas Digital

Página web *single-page* autoral do tipo **link na bio**, desenvolvida como **Projeto 2 da Fase 1 da Residência Trends IT 2026**, utilizando **100% HTML5 semântico e CSS3 externo puro com Flexbox** — sem JavaScript, sem frameworks CSS e sem etapa de build.

---

## Links Configurados

1. **GitHub:** `https://github.com/danielbevilacqua2`
2. **LinkedIn:** `https://www.linkedin.com/in/daniel-bevilacqua-649439100/`
3. **Projetos Trends IT 2026:** `https://github.com/danielbevilacqua2/projetos-trends-it-2026`
4. **Projetos Oracle ONE (Alura 2024):** `https://github.com/danielbevilacqua2/Projetos-ONE---Oracle-Next-Education-Alura-2024`
5. *(Comentado no `index.html`, pronto para ativação futura)* **Atividades Extensionistas**

---

## Decisões de Design e Engenharia

- **Identidade Visual Autoral (`:root`):** Tema *Deep Slate & Emerald/Cyan* com tipografia via Google Fonts (`Space Grotesk` para títulos e `Plus Jakarta Sans` para corpo/botões, com *fallbacks* nativos do sistema).
- **Contraste WCAG AA+/AAA:**
  - Texto principal (`#f8fafc` sobre `#0f172a`): **17.06:1** (AAA)
  - Texto secundário (`#cbd5e1` sobre `#162235`): **10.76:1** (AAA)
  - Destaque (`#2dd4bf` sobre `#0f172a`): **9.59:1** (AAA)
  - Rodapé (`#94a3b8` sobre `#0f172a`): **6.96:1** (AA+)
- **Layout 100% Flexbox & Mobile First (`320px` a `1440px`):**
  - Centralização vertical e horizontal da página e do cartão via Flexbox.
  - Proteções explícitas contra overflow horizontal (`box-sizing: border-box`, `overflow-x: clip`, `min-width: 0` em itens flex e `overflow-wrap: anywhere`).
  - Media queries progressivas em `480px` e `768px`, preservando leitura confortável (`max-width: 480px`) em telas largas (`1440px+`).
- **Botões Claramente Clicáveis no Mobile (Sem Hover):**
  - Altura mínima de toque de `60px` nos links principais e `44px × 44px` nos ícones do rodapé, bordas visíveis, sombra/elevação, ícone temático, seta direcional `↗` e estados suaves `:hover`, `:focus-visible` e `:active` (com suporte a `prefers-reduced-motion`).
- **Zero JavaScript e Performance:**
  - Nenhum arquivo `.js`, nenhuma tag `<script>`, nenhum framework CSS e nenhuma tabela de layout.
  - Avatar vetorial circular (`./assets/avatar-daniel.svg`, `1,950 B`) com `border-radius: 50%` e `object-fit: cover`.
  - Todos os links externos abrem em nova aba com `target="_blank" rel="noopener noreferrer"`.

---

## Estrutura de Diretórios

```text
Projeto 2 - BioLink Pro/
├── index.html                  # Página principal em HTML5 semântico
├── css/
│   └── style.css               # Folha de estilo externa (Mobile First + Flexbox + :root)
├── assets/
│   └── avatar-daniel.svg       # Avatar circular vetorial otimizado (< 2 KB)
├── specs/
│   └── biolink-pro/
│       ├── requirements.md     # Requisitos Funcionais, Não Funcionais e Inversos
│       ├── design.md           # Arquitetura, contratos e decisões de design
│       └── tasks.md            # Plano executável de tarefas
├── docs/
│   └── qa/
│       ├── plano-de-teste.md   # Estratégia QA (Modelo V) e Matriz de Rastreabilidade
│       ├── casos-de-teste.md   # Casos de Teste 50/50 (RF/RNF + RI)
│       └── sumario-testes.md   # Relatório final de execução e qualidade
└── README.md
```

---

## Como Executar Localmente

Por usar caminhos 100% relativos e zero build:
1. Abra `index.html` diretamente no navegador, **ou**
2. Use a extensão **Live Server** no VS Code / qualquer servidor HTTP estático.

---

## Como Publicar (GitHub Pages e Vercel)

### GitHub Pages
1. Faça push do repositório para o GitHub.
2. Acesse **Settings → Pages**.
3. Em **Build and deployment**, selecione **Deploy from a branch** e escolha a branch principal (ou publique a pasta do projeto em repositório dedicado com `index.html` na raiz).
4. Salve e aguarde o link público `https://<usuario>.github.io/<repositorio>/`.

### Vercel
1. Acesse [vercel.com](https://vercel.com) e clique em **Add New → Project**.
2. Importe o repositório `projetos-trends-it-2026`.
3. Em **Root Directory**, selecione `Projeto 2 - BioLink Pro`.
4. Mantenha **Framework Preset** como `Other` e deixe **Build Command** vazio.
5. Clique em **Deploy**.

---

## Garantia de Qualidade (SDD + QA Modelo V)

- **Especificações:** [`specs/biolink-pro/requirements.md`](./specs/biolink-pro/requirements.md), [`design.md`](./specs/biolink-pro/design.md) e [`tasks.md`](./specs/biolink-pro/tasks.md).
- **Relatórios de QA:** [`docs/qa/plano-de-teste.md`](./docs/qa/plano-de-teste.md), [`casos-de-teste.md`](./docs/qa/casos-de-teste.md) e [`sumario-testes.md`](./docs/qa/sumario-testes.md).
