# Plano de Teste — Connect Hub (API e Integração Full-Stack)

- **ID do Plano:** `PT-CONNECT-HUB-v1.0`
- **Versão da Spec (`requirements.md` / `design.md`):** `v1.0 (specs/connect-hub/)`
- **Data:** `30/12/2026`
- **Objetivo:** Validar a aderência da entrega full-stack do Connect Hub aos requisitos funcionais (`RF-001` a `RF-005`), não funcionais (`RNF-001` a `RNF-004`) e requisitos inversos (`RI-001` a `RI-005`), garantindo segurança de autenticação JWT, proteção anti-IDOR, integridade relacional SQLite e resiliência de integração cliente-servidor.

---

## 1. Escopo

### Recursos a Serem Testados
- **Requisitos Funcionais:**
  - `RF-001`: Cadastro de usuários com validação de campos, normalização de e-mail, unicidade (`409`) e hash `scrypt`.
  - `RF-002`: Login com validação em tempo constante (`timingSafeEqual`), emissão de JWT assinado com expiração e erro genérico `401`.
  - `RF-003`: Proteção de rotas privadas na API (`Authorization: Bearer <token>`) e no frontend, além de isolamento estrito entre usuários (anti-IDOR).
  - `RF-004`: CRUD completo de contatos (`POST`, `GET`, `GET /:id`, `PUT /:id`, `DELETE /:id`, busca `?search=`) persistido em SQLite com chave estrangeira `user_id`.
  - `RF-005`: Experiência de integração na UI (estados de loading bloqueando cliques duplicados, mensagens de sucesso/erro, redirecionamento em `401`).
- **Requisitos Não Funcionais:**
  - `RNF-001`: Arquitetura em camadas (`routes`, `controllers`, `services`, `repositories`, `middlewares`, `config`, `db`).
  - `RNF-002`: Segurança profissional (hash, JWT, CORS configurável, SQL parametrizado, `.env.example`).
  - `RNF-003`: Resiliência e tratamento global de erros (`asyncHandler`, `errorMiddleware`, JSON malformado, ID inválido).
  - `RNF-004`: Prontidão para publicação (`PORT`, `DB_PATH`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`, `VITE_API_URL`, `README.md`).
- **Requisitos Inversos:**
  - `RI-001`: Sem senha em texto puro no banco e sem vazamento de `password_hash` nas respostas JSON.
  - `RI-002`: Sem acesso a rotas privadas sem JWT válido e não expirado.
  - `RI-003`: Sem escalada de privilégio / IDOR (leitura, edição, exclusão ou forjamento de `user_id` de outro usuário).
  - `RI-004`: Sem vazamento de `.env` no Git e bloqueio de subida em `production` sem `JWT_SECRET` forte.
  - `RI-005`: Sem SQL Injection e sem registros órfãos (`PRAGMA foreign_keys = ON`).

### Recursos a Não Serem Testados (com justificativa)
- **Recuperação de senha por e-mail, OAuth/login social, RBAC avançado e upload de arquivos binários:** Explicitamente fora de escopo em `requirements.md`.
- **Testes de carga/estresse (ex.: JMeter com centenas de VUs):** Não há RNF de throughput/concorrência especificado nesta versão `v1.0`.

---

## 2. Estratégia e Níveis

| Nível / Tipo | Técnica | Ferramenta | Critério de Cobertura |
|---|---|---|---|
| Unidade | Caixa Branca | `Vitest` (Node.js) | `passwordService`, `tokenService`, `loadEnv`, `PRAGMA foreign_keys` |
| Integração (API + SQLite) | Caixa Cinza (SQLite real `:memory:`) | `Vitest` + `Supertest` | 100% dos endpoints REST, status codes, persistência e constraints SQL |
| Funcional / UI | Caixa Preta (50/50) | `Vitest` + `React Testing Library` + `jsdom` | Fluxos de login, proteção de rota, loading, erro `401` e criação de contato |
| Regressão / Fumaça | Automatizada | `npm test` + `npm run build` | 100% de passagem sem erros de compilação TypeScript ou Vite |
| Segurança & BD | Negativo / Inverso | `Supertest` + inspeção SQL direta | Anti-IDOR, SQLi, hash de senha, integridade de FK, validação de `.env` |

---

## 3. Critérios de Controle
- **Entrada:** Specs `requirements.md`, `design.md` e `tasks.md` auditadas e aprovadas; dependências instaladas; ambiente isolado configurado.
- **Saída (Conclusão):** 100% dos CTs executados (`CT-001` a `CT-020`), 0 defeitos `Críticos` ou `Alto Risco` abertos, build de produção (`npm run build`) verde.
- **Suspensão:** Falha no `typecheck`, quebra no *Smoke Test* ou erro bloqueador de inicialização da suíte.
- **Retomada:** Correção aplicada + reexecução completa de regressão (`npm test && npm run build`).

---

## 4. Ambiente, Massa de Dados e Riscos
- **Ambiente:** Windows 11, Node.js `v26.15.1` (`node:sqlite` nativo), TypeScript `5.7.3`, Express `4.21.2`, React `19.0.0`, Vite `6.4.6`, Vitest `3.2.7`.
- **Massa de Dados:** Usuários distintos (Usuário A e Usuário B) para validação de isolamento horizontal (IDOR), e-mails com variações de caixa alta/baixa, senhas válidas (≥ 8 chars) e inválidas (< 8 chars), payloads de SQL Injection (`' OR '1'='1`), JSON malformado, tokens expirados/adulterados e contatos com campos obrigatórios e opcionais.
- **Riscos e Contingências:**
  - *Compatibilidade de `localStorage` no Node 26 + jsdom:* Mitigado com polyfill determinístico em `frontend/src/test/setup.ts`.
  - *Isolamento entre testes de banco:* Mitigado instanciando um banco SQLite `:memory:` novo em `beforeEach` e fechando em `afterEach`.
