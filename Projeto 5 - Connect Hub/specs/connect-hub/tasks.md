# Plano de Implementação e QA — Connect Hub

## 1. Matriz de Rastreabilidade e Casos de Teste (Regra 50/50)

| ID | Requisito | Tipo | Cenário / Descrição | Resultado Esperado |
|---|---|---|---|---|
| CT-001 | RF-001 | Positivo | Cadastro com nome, e-mail válido e senha ≥ 8 chars | HTTP `201`, retorna `token` e `user` sem `password_hash`; senha salva como hash no SQLite |
| CT-002 | RF-001 | Negativo | Cadastro com e-mail já existente (incluindo maiúsculas) | HTTP `409 Conflict`, registro não duplicado |
| CT-003 | RF-001 | Negativo | Cadastro com senha < 8 chars, e-mail inválido ou nome vazio | HTTP `400 Bad Request` com `details` por campo |
| CT-004 | RF-002 | Positivo | Login com e-mail e senha corretos | HTTP `200`, retorna JWT válido e dados públicos do usuário |
| CT-005 | RF-002 | Negativo | Login com e-mail inexistente ou senha incorreta | HTTP `401` com mensagem genérica `"E-mail ou senha inválidos"` |
| CT-006 | RF-003, RI-002 | Negativo | Acesso a `/api/contacts` e `/api/auth/me` sem header `Authorization` | HTTP `401 Unauthorized` |
| CT-007 | RF-003, RI-002 | Negativo | Acesso com JWT malformado, assinatura inválida ou expirado | HTTP `401 Unauthorized` |
| CT-008 | RF-004 | Positivo | Criar contato autenticado (`POST /api/contacts`) | HTTP `201`, contato salvo vinculado ao `user_id` do token |
| CT-009 | RF-004 | Positivo | Listar contatos e filtrar via `?search=` (`GET /api/contacts`) | HTTP `200`, retorna apenas contatos do usuário autenticado |
| CT-010 | RF-004 | Positivo | Atualizar contato próprio (`PUT /api/contacts/:id`) | HTTP `200`, campos atualizados e `updated_at` alterado |
| CT-011 | RF-004 | Positivo | Excluir contato próprio (`DELETE /api/contacts/:id`) | HTTP `204`, contato removido do banco |
| CT-012 | RF-004 | Negativo | Criar/editar contato com nome vazio ou e-mail inválido | HTTP `400 Bad Request` |
| CT-013 | RF-003, RI-003 | Negativo | Usuário A tenta `GET`, `PUT` ou `DELETE` contato do Usuário B | HTTP `404 Not Found`; contato do Usuário B permanece intacto |
| CT-014 | RI-001 | Negativo | Inspeção de respostas de `/register`, `/login`, `/me` e banco | Nenhum `password_hash` exposto; banco não contém senha em texto puro |
| CT-015 | RI-005 | Negativo | Tentativa de SQL Injection em login e busca (`' OR '1'='1`) | Query parametrizada trata como string literal, sem vazamento |
| CT-016 | RI-005 | Negativo | Inserção direta de contato com `user_id` inexistente no SQLite | Erro de `FOREIGN KEY constraint failed` (`PRAGMA foreign_keys = ON`) |
| CT-017 | RNF-003 | Negativo | Envio de JSON malformado ou ID não numérico (`/api/contacts/abc`) | HTTP `400 Bad Request` sem derrubar o servidor |
| CT-018 | RF-005 | Positivo | UI exibe loading e desabilita submit durante requisição | Botão `disabled` durante fetch; feedback de sucesso exibido |
| CT-019 | RF-005, RF-003 | Negativo | UI exibe erro de API/rede e redireciona ao login em `401` | Mensagem legível na tela; sessão limpa em `401` |
| CT-020 | RNF-004, RI-004 | Positivo/Neg | `.gitignore` ignora `.env`; `.env.example` presente; `env.ts` rejeita produção sem `JWT_SECRET` | Erro explícito em produção sem segredo; `.env` fora do Git |

---

## 2. Tarefas Sequenciais de Implementação

- [x] **Task 1 — Estrutura Base do Projeto e Configuração Segura**
  - **Arquivos:** `package.json`, `.gitignore`, `backend/package.json`, `backend/tsconfig.json`, `backend/vitest.config.ts`, `backend/.env.example`, `frontend/package.json`, `frontend/tsconfig.json`, `frontend/vite.config.ts`, `frontend/.env.example`.
  - **Requisitos:** `RNF-001`, `RNF-004`, `RI-004`.
  - **Critério de Conclusão:** Dependências instaladas sem erros e scripts de `typecheck`/`test` prontos.

- [x] **Task 2 — Configuração de Ambiente, Banco SQLite e Camada de Erros**
  - **Arquivos:** `backend/src/config/env.ts`, `backend/src/db/database.ts`, `backend/src/errors/AppError.ts`, `backend/src/middlewares/errorMiddleware.ts`.
  - **Requisitos:** `RNF-002`, `RNF-003`, `RNF-004`, `RI-004`, `RI-005`.
  - **Critério de Conclusão:** Banco cria tabelas `users` e `contacts` com `PRAGMA foreign_keys = ON` e rejeita registros órfãos.

- [x] **Task 3 — Serviços de Segurança (Hash `scrypt` e JWT)**
  - **Arquivos:** `backend/src/services/passwordService.ts`, `backend/src/services/tokenService.ts`, `backend/src/middlewares/authMiddleware.ts`.
  - **Requisitos:** `RF-001`, `RF-002`, `RF-003`, `RNF-002`, `RI-001`, `RI-002`.
  - **Critério de Conclusão:** Testes unitários de hash/verificação e geração/expiração/invalidação de JWT passando.

- [x] **Task 4 — Módulo de Autenticação (Repository, Service, Controller, Routes)**
  - **Arquivos:** `backend/src/repositories/userRepository.ts`, `backend/src/services/authService.ts`, `backend/src/controllers/authController.ts`, `backend/src/routes/authRoutes.ts`.
  - **Requisitos:** `RF-001`, `RF-002`, `RF-003`, `RI-001`.
  - **Critério de Conclusão:** Endpoints `/api/auth/register`, `/api/auth/login` e `/api/auth/me` operando com validação e sem vazar `password_hash`.

- [x] **Task 5 — Módulo de Contatos CRUD com Isolamento por Usuário**
  - **Arquivos:** `backend/src/repositories/contactRepository.ts`, `backend/src/services/contactService.ts`, `backend/src/controllers/contactController.ts`, `backend/src/routes/contactRoutes.ts`, `backend/src/app.ts`, `backend/src/server.ts`.
  - **Requisitos:** `RF-003`, `RF-004`, `RNF-001`, `RNF-002`, `RNF-003`, `RI-002`, `RI-003`, `RI-005`.
  - **Critério de Conclusão:** CRUD completo protegido por JWT com isolamento total entre usuários.

- [x] **Task 6 — Suíte de Testes do Backend (Unidade + Integração API/SQLite)**
  - **Arquivos:** `backend/src/__tests__/security.unit.test.ts`, `backend/src/__tests__/api.integration.test.ts`.
  - **Requisitos:** `CT-001` a `CT-017` e `CT-020`.
  - **Critério de Conclusão:** 100% dos testes passando via `npm --prefix backend test` e `typecheck` limpo.

- [x] **Task 7 — Frontend: Cliente API, Contexto de Autenticação e Rotas Protegidas**
  - **Arquivos:** `frontend/index.html`, `frontend/src/types/index.ts`, `frontend/src/services/api.ts`, `frontend/src/context/AuthContext.tsx`, `frontend/src/App.tsx`, `frontend/src/main.tsx`.
  - **Requisitos:** `RF-002`, `RF-003`, `RF-005`.
  - **Critério de Conclusão:** Sessão gerenciada com token Bearer, redirecionamento automático em `401` e tela pública/privada isoladas.

- [x] **Task 8 — Frontend: Interface de Login/Cadastro e Dashboard CRUD de Contatos**
  - **Arquivos:** `frontend/src/components/AlertBanner.tsx`, `frontend/src/components/AuthForm.tsx`, `frontend/src/components/ContactFormModal.tsx`, `frontend/src/components/ContactList.tsx`, `frontend/src/pages/AuthPage.tsx`, `frontend/src/pages/DashboardPage.tsx`, `frontend/src/styles.css`.
  - **Requisitos:** `RF-001`, `RF-002`, `RF-004`, `RF-005`.
  - **Critério de Conclusão:** Fluxo completo de cadastro, login, listagem, busca, criação, edição, exclusão, loading e tratamento de erros.

- [x] **Task 9 — Suíte de Testes do Frontend**
  - **Arquivos:** `frontend/src/__tests__/App.test.tsx`, `frontend/src/test/setup.ts`.
  - **Requisitos:** `CT-018`, `CT-019`, `RF-001..RF-005`.
  - **Critério de Conclusão:** 100% dos testes passando via `npm --prefix frontend test` e `npm --prefix frontend run build` sem erros.

- [x] **Task 10 — Documentação (`README.md`), Smoke Test End-to-End e Sumário de QA**
  - **Arquivos:** `README.md`, atualização de checkboxes em `specs/connect-hub/tasks.md`.
  - **Requisitos:** `RNF-004`, `RI-004`, Fase 3 e Fase 4 do Modelo V.
  - **Critério de Conclusão:** Build completo (`npm run build`), testes completos (`npm test`) e verificação de integridade final aprovados.
