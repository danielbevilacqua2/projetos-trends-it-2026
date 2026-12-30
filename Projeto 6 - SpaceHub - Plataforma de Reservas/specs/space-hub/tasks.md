# Plano de Implementação (Tasks) — SpaceHub

- [x] **Task 1: Estrutura do Monorepo e Variáveis de Ambiente**
  - Arquivos: `package.json`, `.gitignore`, `backend/package.json`, `backend/tsconfig.json`, `backend/vitest.config.ts`, `backend/.env.example`, `frontend/package.json`, `frontend/tsconfig.json`, `frontend/vite.config.ts`, `frontend/.env.example`.
  - Requisitos: RNF-001, RNF-002, RI-003.
  - Critério de conclusão: dependências instaladas (`npm run install:all`) e `.env` protegido no `.gitignore`.

- [x] **Task 2: Banco SQLite (`node:sqlite`), Config e Middleware Global de Erros**
  - Arquivos: `backend/src/config/env.ts`, `backend/src/db/database.ts`, `backend/src/errors/AppError.ts`, `backend/src/middlewares/errorMiddleware.ts`, `backend/src/utils/dateUtils.ts`.
  - Requisitos: RNF-001, RNF-004.
  - Critério de conclusão: tabelas `users`, `spaces` e `bookings` criadas com `PRAGMA foreign_keys = ON`, `CHECK` constraints e tratamento global de erros (`AppError`, `MulterError`, `500`).

- [x] **Task 3: Autenticação JWT, Hash `scrypt` e RBAC (`HOST`/`GUEST`)**
  - Arquivos: `backend/src/services/passwordService.ts`, `backend/src/services/tokenService.ts`, `backend/src/repositories/userRepository.ts`, `backend/src/services/authService.ts`, `backend/src/controllers/authController.ts`, `backend/src/middlewares/authMiddleware.ts`, `backend/src/routes/authRoutes.ts`.
  - Requisitos: RF-001, RNF-002, RI-002, RI-003.
  - Critério de conclusão: cadastro/login/logout/`/me` funcionando, `password_hash` nunca exposto e `401`/`403` aplicados.

- [x] **Task 4: Storage Desacoplado, Upload Seguro e CRUD de Espaços + Busca Dinâmica**
  - Arquivos: `backend/src/storage/imageValidator.ts`, `backend/src/storage/storageService.ts`, `backend/src/middlewares/uploadMiddleware.ts`, `backend/src/repositories/spaceRepository.ts`, `backend/src/services/spaceService.ts`, `backend/src/controllers/spaceController.ts`, `backend/src/routes/spaceRoutes.ts`.
  - Requisitos: RF-002, RF-003, RNF-003, RI-002, RI-005.
  - Critério de conclusão: CRUD restrito ao `HOST` proprietário (anti-IDOR), validação MIME + *magic bytes* + limite 2MB, camada `StorageService` pronta para Cloudinary/S3 e busca SQL por localização, comodidades e disponibilidade por datas.

- [x] **Task 5: Motor de Reserva Atômica (`BEGIN IMMEDIATE`) e Painel do Hóspede**
  - Arquivos: `backend/src/repositories/bookingRepository.ts`, `backend/src/services/bookingService.ts`, `backend/src/controllers/bookingController.ts`, `backend/src/routes/bookingRoutes.ts`, `backend/src/app.ts`, `backend/src/server.ts`.
  - Requisitos: RF-004, RF-005, RI-001, RI-002.
  - Critério de conclusão: bloqueio transacional retornando `409 Conflict` em sobreposição e concorrência, cálculo `noites × preço_por_noite` no backend, separação `active`/`history` e cancelamento seguro.

- [x] **Task 6: Testes Unitários e de Integração do Backend (Cobertura 50/50)**
  - Arquivos: `backend/src/__tests__/security.unit.test.ts`, `backend/src/__tests__/api.integration.test.ts`.
  - Requisitos: RF-001..RF-005, RNF-001..RNF-004, RI-001..RI-005.
  - Critério de conclusão: `npm --prefix backend test` passando 100% (11/11 testes), incluindo testes de concorrência (`Promise.all`), controle de papéis (`HOST`/`GUEST`), anti-IDOR, validação de upload (*magic bytes*/tamanho/MIME) e SQLi.

- [x] **Task 7: Frontend React Responsivo (Catálogo, Auth, Painel Anfitrião, Minhas Reservas)**
  - Arquivos: `frontend/index.html`, `frontend/src/main.tsx`, `frontend/src/App.tsx`, `frontend/src/styles.css`, `frontend/src/types/index.ts`, `frontend/src/services/api.ts`, `frontend/src/context/AuthContext.tsx`, `frontend/src/components/*`, `frontend/src/pages/*`.
  - Requisitos: RF-001..RF-005, RNF-004, RI-004.
  - Critério de conclusão: interface responsiva conectada exclusivamente à API real, sem dados hardcoded ou `localStorage` para catálogo/reservas.

- [x] **Task 8: Testes de Frontend e Build de Produção**
  - Arquivos: `frontend/src/test/setup.ts`, `frontend/src/__tests__/App.test.tsx`.
  - Requisitos: RNF-004.
  - Critério de conclusão: `npm test` (14/14 testes) e `npm run build` passando sem erros.

- [x] **Task 9: Empacotamento de Produção com Docker (Multi-Stage + Non-Root + Compose)**
  - Arquivos: `backend/Dockerfile`, `backend/.dockerignore`, `frontend/Dockerfile`, `frontend/.dockerignore`, `frontend/nginx.conf`, `docker-compose.yml`, `.env.example` (raiz) e atualização do `README.md`.
  - Requisitos: RNF-002, RNF-003, RI-003, prontidão para nuvem/containers.
  - Critério de conclusão:
    - Dockerfiles multi-stage executando como usuário non-root (`node` no backend e `nginx` unprivileged no frontend).
    - `docker-compose.yml` com volumes nomeados persistentes (`spacehub_db_data` e `spacehub_uploads`), healthcheck do backend e variáveis carregadas via `.env`.
    - Validação de sintaxe (`docker compose config` / build se Docker estiver disponível no ambiente).

- [x] **Task 10: Ampliação de Testes 50/50 de Borda (Overbooking Adjacente, Auto-Reserva e Limite Exato de Upload)**
  - Arquivos: `backend/src/__tests__/api.integration.test.ts`.
  - Requisitos: RF-002, RF-004, RI-001, RI-005.
  - Critério de conclusão: adicionar cenários de borda para upload > 2MB retornando `413` via HTTP multipart, tentativa de auto-reserva pelo próprio `HOST` (`400`), e reserva no passado (`400`), mantendo 100% da suíte verde.
