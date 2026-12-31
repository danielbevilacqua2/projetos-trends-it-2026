# Portfólio — Residência Trends IT 2026

Monorepo reunindo os **6 projetos desenvolvidos ao longo da Residência Trends IT 2026**, evoluindo de fundamentos de identidade digital e portfólio web até sistemas **full-stack** completos com **Spec-Driven Development (SDD)**, bancos relacionais SQL, autenticação JWT, proteção anti-overbooking, empacotamento **Docker multi-stage non-root** e suítes formais de **QA (Modelo V)**.

---

## Catálogo de Projetos

| # | Projeto | Stack Utilizada | Principais Funcionalidades | Destaques de Segurança & QA | Pasta |
| :-: | :--- | :--- | :--- | :--- | :--- |
| **1** | **Desenvolvimento de Identidade Digital** | Documentação, Branding Pessoal, Presença Web | Estruturação de marca pessoal, posicionamento técnico e base de identidade profissional para engenharia de software. | Organização semântica e padronização de perfil profissional. | [Abrir Projeto 1](./Projeto%201%20%E2%80%93%20Desenvolvimento%20de%20Identidade%20Digital) |
| **2** | **BioLink Pro — O Cartão de Visitas Digital** | HTML5 Semântico, CSS3 Puro (Flexbox, `:root`, Mobile First), Google Fonts, SVG Inline | Cartão de visitas digital *single-page* com avatar circular otimizado, 4 botões estratégicos (GitHub, LinkedIn, Trends IT 2026 e Oracle ONE Alura 2024), 5º botão comentado pronto para ativação e rodapé acessível com SVGs inline. | Zero JS, zero frameworks CSS, zero `<table>`, 100% links externos com `target="_blank" rel="noopener noreferrer"`, contraste WCAG AA+/AAA, specs SDD e auditoria `/qa-sdd` em `docs/qa/` (14/14 testes). | [Abrir Projeto 2](./Projeto%202%20-%20BioLink%20Pro) |
| **3** | **Smart Cash — Dashboard Financeiro Inteligente** | Java 25, Spring Boot 3.5, JPA, Flyway, PostgreSQL / H2, React 19, Vite, PrimeReact, Chart.js, Docker | CRUD de movimentações, catálogo normalizado de categorias (3FN), filtros combinados, KPIs em `BigDecimal`, tendência comparativa e gráficos sincronizados. | Precisão monetária (`BigDecimal`), Docker multi-stage non-root + Nginx proxy, OpenSpec (SDD) e validação server-side. | [Abrir Projeto 3](./Projeto%203%20-%20Smart%20Cash) |
| **4** | **Easy Desk — Sistema de Chamados Técnicos** | Node.js, Express, TypeScript, `node:sqlite`, React, Vite, Vitest | Cadastro estruturado de chamados, fila priorizada, ciclo de vida (`Pendente` ↔ `Em Andamento` ↔ `Concluído`), filtros combinados e bloqueio de edição em chamados concluídos (`409`). | Specs SDD (`specs/easy-desk/`), artefatos formais em `docs/qa/`, testes unitários/integração/UI e queries parametrizadas. | [Abrir Projeto 4](./Projeto%204%20-%20Easy%20Desk) |
| **5** | **Connect Hub — API e Integração Full-Stack** | Node.js, Express, TypeScript, `node:sqlite`, JWT, `scrypt`, React, Vite, Vitest | Gestão segura de contatos/conexões por usuário com cadastro, login, logout e sincronização real via API REST + SQLite. | Hash `scrypt` + `timingSafeEqual`, JWT obrigatório, isolamento Anti-IDOR (`id = ? AND user_id = ?`), `PRAGMA foreign_keys = ON`, `.env` fora do Git e relatório QA em `docs/qa/`. | [Abrir Projeto 5](./Projeto%205%20-%20Connect%20Hub) |
| **6** | **SpaceHub — Plataforma de Reservas de Espaços** | Node.js, Express, TypeScript, `node:sqlite`, JWT, `scrypt`, `multer`, React 19, Vite, Docker Compose | Papéis `HOST`/`GUEST`, CRUD de espaços com upload de imagem, busca dinâmica por localização/comodidades/datas livres, motor de reserva atômica e painel Ativas vs. Histórico com cancelamento. | Transações `BEGIN IMMEDIATE` (zero overbooking sob concorrência `Promise.all`), RBAC (`401`/`403`), Anti-IDOR, validação MIME + *magic bytes* (≤ 2MB), Docker multi-stage non-root com volumes persistentes e auditoria completa `/qa-sdd` em `docs/qa/` (15/15 testes). | [Abrir Projeto 6](./Projeto%206%20-%20SpaceHub%20-%20Plataforma%20de%20Reservas) |

---

## Engenharia, Segurança e Qualidade (SDD + QA Modelo V)

Nos projetos full-stack (Projetos 3 a 6), foram adotadas práticas padronizadas de engenharia de software:
- **Spec-Driven Development (SDD):** Especificação prévia de `requirements.md` (com Requisitos Funcionais, Não Funcionais e **Requisitos Inversos**), `design.md` e `tasks.md` antes da implementação.
- **Segurança por Padrão:** Senhas em hash forte (`scrypt`), autenticação JWT, proteção Anti-IDOR, consultas SQL 100% parametrizadas, validação de upload por MIME e *magic bytes*, e segredos isolados via `.env` (`.env` bloqueado no `.gitignore` + `.env.example` documentado).
- **Garantia de Qualidade (`docs/qa/`):** Planos de teste, matrizes de rastreabilidade 100%, casos de teste 50/50 (fluxos válidos vs. limites/exceções/ataques), testes automatizados com Vitest/Supertest/RTL e sumários de encerramento.
- **Prontidão para Produção:** Dockerfiles multi-stage executando com usuários **non-root**, healthchecks e `docker-compose.yml` com volumes persistentes.

---

## Como Executar Qualquer Projeto

Cada projeto possui seu próprio `README.md` com instruções específicas de instalação, variáveis de ambiente (`.env.example`), execução local, testes (`npm test`) e build/Docker (`docker compose up -d --build`).
