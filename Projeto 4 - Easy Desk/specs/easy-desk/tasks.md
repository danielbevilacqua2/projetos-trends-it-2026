# Plano de Implementação e Testes — Easy Desk

> **Regra de Execução (SDD + Modelo V):** Cada task abaixo só é considerada concluída quando seu critério de verificação (testes unitários, integração, UI ou build) passar com sucesso.

---

## Fase 1 — Fundação e Backend (Domínio, SQLite e API REST)

- [x] **Task 1 — Inicializar estrutura do monorepo leve (root, backend e frontend)**
  - **Arquivos:** `package.json`, `.gitignore`, `backend/package.json`, `backend/tsconfig.json`, `backend/vitest.config.ts`, `frontend/package.json`, `frontend/tsconfig.json`, `frontend/vite.config.ts`, `frontend/index.html`
  - **Requisitos:** RNF-003, RNF-001
  - **Critério de conclusão:** `npm install` conclui sem erros em `backend` e `frontend`, e scripts raiz (`dev`, `test`, `build`) estão configurados.

- [x] **Task 2 — Implementar camada de domínio e validações puras**
  - **Arquivos:** `backend/src/domain/ticket.ts`
  - **Requisitos:** RF-001, RF-003, RF-005, RI-001, RI-005
  - **Critério de conclusão:** Enums (`CATEGORIES`, `PRIORITIES`, `STATUSES`, `SORTS`), erros tipados (`ValidationError`, `NotFoundError`, `ConflictError`) e validadores (`validateCreateTicket`, `validateUpdateTicket`, `validateStatusPayload`, `validateListQuery`, `parseTicketId`) implementados com `trim()` e limites exatos da spec.

- [x] **Task 3 — Criar testes unitários de domínio (Caixa Branca + Valor Limite — Regra 50/50)**
  - **Arquivos:** `backend/tests/domain.test.ts`
  - **Requisitos:** RF-001, RF-003, RI-001
  - **Critério de conclusão:** `npm test` no backend executa e aprova cenários válidos, espaços em branco, limites inferiores/superiores (`1`, `2`, `100`, `101`; `2`, `3`, `120`, `121`; `4`, `5`, `2000`, `2001`) e enums inválidos.

- [x] **Task 4 — Implementar camada de banco SQLite (`node:sqlite`) e Repositório**
  - **Arquivos:** `backend/src/db/database.ts`, `backend/src/repositories/ticketRepository.ts`
  - **Requisitos:** RF-001, RF-002, RF-003, RF-004, RF-005, RNF-003, RNF-004, RI-001
  - **Critério de conclusão:** Tabela `tickets` criada com `CHECK` constraints e índices; consultas parametrizadas para `create`, `findById`, `findAll` (filtros combinados + busca case-insensitive + ordenação segura), `update`, `updateStatus`, `delete` e `getSummary`.

- [x] **Task 5 — Implementar Service, Rotas REST e bootstrap do servidor**
  - **Arquivos:** `backend/src/services/ticketService.ts`, `backend/src/routes/tickets.ts`, `backend/src/app.ts`, `backend/src/server.ts`
  - **Requisitos:** RF-001, RF-002, RF-003, RF-004, RF-005, RNF-002, RNF-004, RI-001, RI-003, RI-005
  - **Critério de conclusão:** Todos os endpoints (`/api/health`, `GET/POST /api/tickets`, `GET/PUT/DELETE /api/tickets/:id`, `PATCH /api/tickets/:id/status`) retornam os contratos do `design.md`, bloqueiam edição em `Concluído` com `409 Conflict` e retornam `summary` atualizado em toda operação.

- [x] **Task 6 — Criar testes de integração da API + SQLite (`supertest` + `:memory:`)**
  - **Arquivos:** `backend/tests/tickets.integration.test.ts`
  - **Requisitos:** RF-001..RF-005, RNF-003, RNF-004, RI-001, RI-003, RI-005
  - **Critério de conclusão:** Suíte de integração cobre 100% dos endpoints, fluxo feliz e fluxos de exceção (50/50), persistência em arquivo temporário, bloqueio `409` em chamado concluído, reabertura liberando edição, filtros combinados, ordenação e proteção contra SQL Injection.

---

## Fase 2 — Frontend (SPA React + Vite + TypeScript)

- [x] **Task 7 — Criar tipos compartilhados, cliente HTTP e design system responsivo**
  - **Arquivos:** `frontend/src/types/ticket.ts`, `frontend/src/services/api.ts`, `frontend/src/styles/global.css`, `frontend/src/main.tsx`
  - **Requisitos:** RNF-001, RNF-002
  - **Critério de conclusão:** Cliente HTTP tipado com `ApiError` (preservando `status` e `fields`) e estilos responsivos (desktop/mobile) com paleta semântica para prioridades e status, contraste acessível e foco visível.

- [x] **Task 8 — Implementar componentes de visualização e organização (`SummaryBar`, `FilterBar`, `TicketCard`, `TicketList`)**
  - **Arquivos:** `frontend/src/components/SummaryBar.tsx`, `frontend/src/components/FilterBar.tsx`, `frontend/src/components/TicketCard.tsx`, `frontend/src/components/TicketList.tsx`
  - **Requisitos:** RF-002, RF-003, RF-004, RF-005, RNF-001, RI-005
  - **Critério de conclusão:** Contadores globais clicáveis, filtros combinados com chips ativos e botão `Limpar filtros`, ordenação selecionável, cards escaneáveis com badges de prioridade/status, ações rápidas de ciclo de vida/reabertura e botão Editar desabilitado quando `status === 'Concluído'`.

- [x] **Task 9 — Implementar modais, feedback visual e orquestração em `App.tsx`**
  - **Arquivos:** `frontend/src/components/TicketFormModal.tsx`, `frontend/src/components/DeleteConfirmModal.tsx`, `frontend/src/components/ToastContainer.tsx`, `frontend/src/App.tsx`
  - **Requisitos:** RF-001..RF-005, RNF-002, RI-001..RI-005
  - **Critério de conclusão:** Formulário de criar/editar com validação inline e bloqueio de duplo envio; modal de confirmação explícita para exclusão (RI-004); toasts de sucesso/erro e aviso especial com botão `"Mostrar todos"` quando transição de status ocultar chamado pelo filtro ativo (RI-002); sincronização simultânea de lista + contadores (RI-003).

- [x] **Task 10 — Criar testes automatizados de UI e fluxos (Testing Library + Vitest)**
  - **Arquivos:** `frontend/src/test/setup.ts`, `frontend/src/App.test.tsx`
  - **Requisitos:** RF-001..RF-005, RNF-001, RNF-002, RI-001..RI-005
  - **Critério de conclusão:** `npm test` no frontend valida cadastro válido e bloqueio de campos vazios/espaços, visualização de contadores, transição de status com sincronização simultânea, aviso quando filtro ativo oculta chamado, bloqueio de edição em `Concluído`, e confirmação/cancelamento de exclusão.

---

## Fase 3 — Validação Dinâmica, Smoke Test e Documentação

- [x] **Task 11 — Executar suíte completa, Smoke Test end-to-end e criar `README.md`**
  - **Arquivos:** `README.md`
  - **Requisitos:** Todos (RF-001..RF-005, RNF-001..RNF-004, RI-001..RI-005)
  - **Critério de conclusão:** `npm test` (backend + frontend) 100% verde, `npm run build` no frontend sem erros de TypeScript/Vite, smoke test real na API rodando localmente com persistência verificada, e `README.md` documentando como rodar e testar o projeto.

---

## Matriz de Rastreabilidade (Requisitos → Casos de Teste)

| Requisito | Casos de Teste Planejados (CT) | Camada |
| :--- | :--- | :--- |
| **RF-001** | `CT-001` Criar chamado válido nasce `Pendente` com timestamps e feedback; `CT-002` Bloqueio de campos vazios/apenas espaços e limites de tamanho | Unit + Integração + UI |
| **RF-002** | `CT-003` Listagem com badges de prioridade/status e contadores globais; `CT-004` Estados vazios (sem chamados vs. sem resultado de filtro) | Integração + UI |
| **RF-003** | `CT-005` Transição `Pendente` → `Em Andamento` → `Concluído` atualiza badge, lista e contadores; `CT-006` Reabertura de `Concluído` atualiza `updated_at` e reabilita edição | Integração + UI |
| **RF-004** | `CT-007` Filtros combinados (status + prioridade + categoria + busca case-insensitive) e `Limpar filtros`; `CT-008` Ordenação por prioridade (`Crítica`→`Baixa`), mais recente e mais antigo | Integração + UI |
| **RF-005** | `CT-009` Edição de chamado aberto (`Pendente`/`Em Andamento`) persiste e atualiza UI; `CT-010` Exclusão exige confirmação explícita (cancelar mantém registro, confirmar remove e atualiza contadores) | Integração + UI |
| **RNF-001** | `CT-011` Estrutura semântica acessível (labels, roles, estados disabled) e layout responsivo validado | UI + Verificação Manual |
| **RNF-002** | `CT-012` Feedback visual (toast) em sucesso/erro e proteção contra duplo envio em submissão | UI |
| **RNF-003** | `CT-013` Persistência em arquivo SQLite sobrevive ao fechamento e reabertura da conexão | Integração |
| **RNF-004** | `CT-014` Payload malicioso de SQL Injection na busca/criação é tratado como texto literal; XSS escapado na UI | Integração + UI |
| **RI-001** | `CT-015` Rejeição (HTTP `400` + constraint SQLite) para solicitante/título/descrição vazios ou enums inválidos | Unit + Integração + UI |
| **RI-002** | `CT-016` Alterar status com filtro de status ativo exibe aviso explícito e botão `"Mostrar todos"` | UI |
| **RI-003** | `CT-017` Toda mutação (`POST`/`PUT`/`PATCH`/`DELETE`) retorna e aplica `summary` e lista sincronizados | Integração + UI |
| **RI-004** | `CT-018` Clique único no botão Excluir apenas abre modal; sem confirmação, `DELETE` nunca é chamado | UI |
| **RI-005** | `CT-019` Chamado `Concluído` mantém botão Editar desabilitado na UI e API retorna `409 Conflict` em `PUT` direto | Integração + UI |
