# Matriz de Rastreabilidade e Casos de Teste — SpaceHub

## 1. Matriz de Rastreabilidade (100% dos Requisitos)

| ID Requisito | Descrição Resumida | Fluxo / Camada | Casos de Teste Vinculados |
|---|---|---|---|
| `RF-001` | Cadastro, login, papéis `HOST`/`GUEST`, JWT e `401`/`403` | Auth API + UI | `CT-001`, `CT-002`, `CT-013` |
| `RF-002` | CRUD de espaços pelo `HOST` com upload de imagem validado | Spaces API + Storage | `CT-003`, `CT-004`, `CT-005` |
| `RF-003` | Busca dinâmica por localização, comodidades e datas livres | Spaces API + UI | `CT-006`, `CT-012` |
| `RF-004` | Reserva atômica (`BEGIN IMMEDIATE`), cálculo de valor e `409` | Bookings API | `CT-007`, `CT-008`, `CT-011` |
| `RF-005` | Painel do Hóspede (Ativas vs. Histórico) e cancelamento | Bookings API + UI | `CT-009`, `CT-010`, `CT-014` |
| `RNF-001` | Arquitetura em camadas + SQLite com `PRAGMA foreign_keys = ON` | Backend DB/App | `CT-003`, `CT-007` |
| `RNF-002` | `scrypt`, JWT, CORS via `.env`, queries parametrizadas | Security Unit/API | `CT-001`, `CT-006` |
| `RNF-003` | Validação MIME + *magic bytes*, limite 2MB, storage desacoplado | Upload/Storage | `CT-004`, `CT-005` |
| `RNF-004` | Middleware global de erros, responsividade, build e Docker | API + Frontend + Docker | `CT-005`, `CT-012`, `CT-015` |
| `RI-001` *(Inverso)* | Zero overbooking inclusive sob concorrência | Bookings Transaction | `CT-008` |
| `RI-002` *(Inverso)* | Zero IDOR e zero quebra de papel (`HOST`/`GUEST`) | RBAC + Ownership | `CT-002`, `CT-003`, `CT-010` |
| `RI-003` *(Inverso)* | Zero exposição de `password_hash` e segredos fora do Git | Auth + `.gitignore` | `CT-001`, `CT-015` |
| `RI-004` *(Inverso)* | Zero catálogo/reservas hardcoded ou em `localStorage` | Frontend API | `CT-012`, `CT-014` |
| `RI-005` *(Inverso)* | Zero SQL Injection e zero upload executável/acima do limite | Search + Upload | `CT-004`, `CT-005`, `CT-006` |

---

## 2. Tabela de Casos de Teste (Regra 50/50)

| ID | Requisito / Cenário | Pré-condições | Dados de Entrada | Procedimento | Resultado Esperado | Status |
|---|---|---|---|---|---|---|
| `CT-001` | `RF-001`, `RNF-002`, `RI-003` — Cadastro, Hash `scrypt` e JWT válido | Banco limpo | `CLARA@SpaceHub.com `, senha 12 chars, papel `HOST` | `1.` Registrar via `POST /api/auth/register`. `2.` Verificar hash único com salt e verificação JWT. | HTTP `201`, e-mail normalizado (`clara@spacehub.com`), JWT com `role: HOST`, sem campo `password_hash`. | **Passou** |
| `CT-002` | `RF-001`, `RI-002` — Acesso sem token (`401`) e papel indevido (`403`) | Usuário `GUEST` autenticado | Requisição sem header e `POST /api/spaces` como `GUEST` | `1.` Chamar `GET /api/auth/me` sem Bearer. `2.` Chamar `POST /api/spaces` com token `GUEST`. | HTTP `401 Unauthorized` sem token e HTTP `403 Forbidden` para `GUEST`. | **Passou** |
| `CT-003` | `RF-002`, `RI-002` — CRUD de Espaços do `HOST` + Anti-IDOR | `HOST A` e `HOST B` registrados | Espaço válido com PNG real; tentativas `PUT`/`DELETE` do `HOST B` | `1.` `HOST A` cria espaço. `2.` `HOST B` tenta editar/excluir o ID do `HOST A`. `3.` `HOST A` edita e exclui. | Criação `201`; tentativas do `HOST B` bloqueadas com `403`; edição/exclusão do dono `200`. | **Passou** |
| `CT-004` | `RNF-003`, `RI-005` — Validação de *magic bytes* e MIME | `HOST` autenticado | PNG/JPG/WEBP válidos vs. script `#!/bin/bash` com MIME `image/png` e `text/html` | `1.` Validar buffers unitários. `2.` Enviar script disfarçado em `POST /api/spaces`. | Imagens válidas aceitas; script disfarçado e MIME inválido rejeitados com `400`. | **Passou** |
| `CT-005` | `RNF-003`, `RNF-004`, `RI-005` — Limite de upload (> 2MB) via HTTP | `HOST` autenticado | Arquivo PNG de `2MB + 1KB` | `1.` Enviar multipart para `POST /api/spaces`. | `MulterError` capturado pelo middleware global retornando HTTP `413 Payload Too Large`. | **Passou** |
| `CT-006` | `RF-003`, `RI-005` — Busca por disponibilidade de datas, comodidades e SQLi | Espaço X reservado de `2027-05-10` a `2027-05-12` | Buscas `11/05-13/05`, `12/05-14/05` + comodidades, e `location="' OR '1'='1"` | `1.` Consultar `GET /api/spaces` para cada cenário. | `11/05-13/05` exclui Espaço X; `12/05-14/05` (adjacente) inclui; SQLi retorna `[]` com HTTP `200`. | **Passou** |
| `CT-007` | `RF-004` — Reserva válida e cálculo de preço | Espaço livre (`R$ 200/noite`), `GUEST` autenticado | `checkIn: 2027-05-10`, `checkOut: 2027-05-12` | `1.` Enviar `POST /api/bookings`. | HTTP `201`, `nights: 2`, `totalPrice: 400`, `status: CONFIRMED`. | **Passou** |
| `CT-008` | `RF-004`, `RI-001` — Sobreposição e Concorrência (`Promise.all`) | Espaço livre em `2027-06-01` a `2027-06-04` | 3 requisições simultâneas sobrepostas para o mesmo espaço | `1.` Disparar `Promise.all` em `POST /api/bookings`. | Estritamente `1` resposta `201` e `2` respostas `409 Conflict` (zero overbooking). | **Passou** |
| `CT-009` | `RF-005` — Painel do Hóspede (Ativas vs. Histórico) e liberação de datas | Reserva futura confirmada | `GET /api/bookings/me` e `PATCH /api/bookings/:id/cancel` | `1.` Consultar ativas. `2.` Cancelar reserva. `3.` Consultar histórico. `4.` Outro hóspede reserva mesmas datas. | Reserva move de `active` para `history` (`CANCELLED`) e novo hóspede consegue reservar (`201`). | **Passou** |
| `CT-010` | `RF-005`, `RI-002` — Anti-IDOR no cancelamento de reserva | Reserva pertencente ao `GUEST 1` | `GUEST 2` chama `PATCH /api/bookings/:id/cancel` | `1.` Enviar requisição com token do `GUEST 2`. | HTTP `403 Forbidden`; reserva permanece `CONFIRMED`. | **Passou** |
| `CT-011` | `RF-004` — Bordas: Auto-reserva, Data Passada e `HOST` reservando outro espaço | `HOST A` dono do espaço, `HOST B` outro anfitrião | Auto-reserva (`HOST A`), data `2020-01-10`, e `HOST B` em `2027-09-10` | `1.` Testar os 3 envios em `POST /api/bookings`. | Auto-reserva `400`; data passada `400`; `HOST B` reservando espaço de `HOST A` retorna `201`. | **Passou** |
| `CT-012` | `RF-003`, `RI-004` — UI Catálogo e Busca Dinâmica via API | Frontend montado com API mockada | Filtro `location = "Paulista"` | `1.` Renderizar `App`. `2.` Digitar localização e clicar em Buscar. | Renderiza espaços da API e dispara `GET /api/spaces?location=Paulista`. | **Passou** |
| `CT-013` | `RF-001` — UI Cadastro com papel `HOST` | Frontend sem sessão | Cadastro selecionando `Anfitrião (HOST)` | `1.` Abrir modal, preencher formulário como `HOST` e enviar. | Exibe badge `Anfitrião` e libera botão `Painel do Anfitrião`. | **Passou** |
| `CT-014` | `RF-005`, `RI-004` — UI Separação Reservas Ativas e Histórico | Sessão `GUEST` com 1 ativa e 1 cancelada | Retorno de `/api/bookings/me` | `1.` Navegar para `Minhas Reservas`. | Exibe seções `Reservas Ativas (1)` com botão cancelar e `Histórico (1)`. | **Passou** |
| `CT-015` | `RNF-002`, `RNF-004`, `RI-003` — Build Produção e Docker Compose | Dockerfiles multi-stage non-root e `docker-compose.yml` | `npm run build` e `docker compose config --quiet` | `1.` Executar typecheck, Vite build e validação Compose. | Exit code `0` em todos os comandos; volumes persistentes e `.env` no `.gitignore`. | **Passou** |
