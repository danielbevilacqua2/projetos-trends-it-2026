# Especificação de Requisitos — BioLink Pro (O Cartão de Visitas Digital)

## 1. Visão Geral e Objetivo de Negócio
Construir uma página web *single-page* autoral do tipo "link na bio" (**BioLink Pro**), leve, responsiva (*Mobile First*) e com identidade visual própria, funcionando como um cartão de visitas digital profissional hospedável no **GitHub Pages** ou **Vercel**.

### Escopo
- **Incluído:** Página única em HTML5 semântico e CSS3 externo com Flexbox, foto de perfil circular otimizada, nome, bio curta, lista de pelo menos 4 botões de links interativos (abrindo em nova aba), rodapé com ícones de contato rápido em SVG, paleta e tipografia próprias (Google Fonts), responsividade total e documentação de QA + `README.md`.
- **Fora de Escopo (Proibido nesta fase):** JavaScript, banco de dados, painel administrativo, frameworks CSS (Bootstrap, Tailwind, etc.), ferramentas *low-code* e layouts baseados em `<table>`.

---

## 2. Requisitos Funcionais (RF)

### RF-001 — Cabeçalho de Perfil (Identidade)
A página deve exibir um bloco de perfil centralizado dentro de `<header>` contendo:
- **Foto de perfil circular** otimizada (leve para carregamento rápido no celular) com texto alternativo (`alt`) descritivo e caminho relativo válido.
- **Nome do profissional** (`<h1>`) e **breve bio** descrevendo posicionamento e área de atuação.

- **Critério de Aceite:**
  - **Dado** o carregamento da página em celular ou desktop
  - **Quando** o `<header>` for renderizado
  - **Então** a imagem deve aparecer em formato circular (`border-radius: 50%` e `object-fit: cover`), sem distorção e sem quebra de caminho.

### RF-002 — Lista de Links Interativos (Mínimo 4 Botões)
Dentro de `<main>` (com `<nav>` semântica), a página deve apresentar **pelo menos 4 botões de links** visualmente consistentes apontando para canais estratégicos (GitHub, LinkedIn, Portfólio Trends IT 2026, Portfólio Oracle ONE / Alura, Contato Direto por E-mail).
- Todos os links externos devem abrir em **nova aba** (`target="_blank" rel="noopener noreferrer"`).
- Os botões devem ter aparência claramente clicável mesmo sem mouse (bordas, contraste, sombra/elevação e área de toque confortável no mobile) e feedback visual em `:hover`, `:focus-visible` e `:active`.

- **Critério de Aceite:**
  - **Dado** um visitante clicando em qualquer botão de link
  - **Quando** acionar o botão
  - **Então** o destino deve abrir em uma nova aba preservando a página do BioLink aberta, e no desktop o estado `:hover` deve apresentar transição suave.

### RF-003 — Rodapé com Ícones de Contato Rápido
A página deve conter um `<footer>` semântico com ícones de contato rápido (SVG inline acessível com `aria-label`, sem dependência de scripts externos) e assinatura discreta.

- **Critério de Aceite:**
  - **Dado** o rodapé da página
  - **Quando** o usuário interagir via toque, mouse ou teclado (`Tab`)
  - **Então** todos os ícones devem estar centralizados com Flexbox, legíveis e com links funcionais em nova aba.

### RF-004 — Identidade Visual Própria e Acessibilidade
O projeto deve aplicar um tema visual autoral (fugindo do estilo genérico padrão do navegador) utilizando variáveis CSS (`:root`), paleta harmônica, fonte externa (Google Fonts com *fallback*), bordas arredondadas, sombras sutis e contraste legível (padrão WCAG AA).

---

## 3. Requisitos Não Funcionais (RNF)

- **RNF-001 (HTML5 Semântico e Meta Viewport):** Uso obrigatório de `<header>`, `<main>`, `<nav>`, `<footer>`, atributo `lang="pt-BR"` e `<meta name="viewport" content="width=device-width, initial-scale=1.0">`.
- **RNF-002 (CSS Externo e Flexbox):** Todo o estilo deve residir em arquivo externo (`css/style.css`), utilizando **Flexbox** para centralização vertical/horizontal e espaçamento entre os componentes.
- **RNF-003 (Responsividade Mobile First):** A interface deve funcionar em qualquer largura de tela (de `320px` até desktops largos) sem barra de rolagem horizontal (`overflow-x`), sem cortes e sem desalinhamentos.
- **RNF-004 (Performance e Publicação):** Caminhos 100% relativos (`./assets/...`, `./css/...`), imagem otimizada (avatar SVG vetorial leve < 5 KB) e estrutura pronta para deploy direto no **GitHub Pages** ou **Vercel** sem etapa de build.

---

## 4. Requisitos Inversos (RI — O que o sistema NUNCA pode fazer)

- **RI-001 (Zero JavaScript):** Nenhum arquivo `.js`, nenhuma tag `<script>` e nenhum manipulador inline (`onclick`, etc.).
- **RI-002 (Zero Frameworks CSS):** Proibido importar Bootstrap, Tailwind CSS, Bulma ou qualquer biblioteca pronta de componentes.
- **RI-003 (Zero Tabela para Layout):** Proibido usar `<table>`, `<tr>` ou `<td>` para posicionar elementos.
- **RI-004 (Zero Links Externos na Mesma Aba):** Nenhum link externo pode omitir `target="_blank"` e `rel="noopener noreferrer"`.
- **RI-005 (Zero Scroll Horizontal ou Quebra no Mobile):** A página nunca pode gerar barra de rolagem horizontal em telas de `320px` a `430px` nem perder a aparência clicável dos botões em dispositivos sem hover.
