# Design Técnico — SpaceHub (Plataforma de Reservas de Espaços)

## 1. Arquitetura do Módulo

Aplicação Full-Stack em monorepo (`backend/` e `frontend/`) pronta para desenvolvimento local e empacotamento em produção via Docker:

- **Backend (`Node.js 22+/26 + Express + TypeScript + node:sqlite`):**
  - Arquitetura em camadas estritas (`RNF-001`): `config/`, `db/`, `errors/`, `storage/`, `repositories/`, `services/`, `middlewares/`, `controllers/`, `routes/`.
  - Persistência relacional real via `node:sqlite` (`DatabaseSync`) com `PRAGMA foreign_keys = ON`, `PRAGMA journal_mode = WAL`, `PRAGMA busy_timeout = 5000` e transações `BEGIN IMMEDIATE` para bloqueio determinístico contra *overbooking* concorrente (`RF-004`, `RI-001`).
  - Autenticação stateless via JWT (`jsonwebtoken`) contendo `sub` (userId) e `role` (`HOST` | `GUEST`), com senhas protegidas por `crypto.scrypt` + salt aleatório de 16 bytes + `crypto.timingSafeEqual` (`RF-001`, `RNF-002`, `RI-003`).
  - Upload de mídia com `multer.memoryStorage()` + validação dupla (MIME type + assinatura binária *magic bytes* + limite máximo de 2MB) + camada `StorageService` desacoplada (`LocalDiskStorageService` em dev/Docker local, interface pronta para `Cloudinary` ou `S3` via `STORAGE_DRIVER`) (`RF-002`, `RNF-003`, `RI-005`).
- **Frontend (`React 19 + Vite + TypeScript + Lucide Icons`):**
  - Interface responsiva (desktop e mobile) com estados de *loading*, alertas amigáveis e zero dados hardcoded ou persistência de catálogo/reservas em `localStorage` (`RNF-004`, `RI-004`).

---

## 2. Modelo de Dados / Schema SQLite

Inicializado de forma idempotente em `backend/src/db/database.ts` com `PRAGMA foreign_keys = ON`:

### Tabela `users`
| Coluna | Tipo | Constraints |
|---|---|---|
| `id` | INTEGER | `PRIMARY KEY AUTOINCREMENT` |
| `name` | TEXT | `NOT NULL` |
| `email` | TEXT | `NOT NULL UNIQUE` (normalizado em minúsculas) |
| `password_hash` | TEXT | `NOT NULL` (`salt:derivedKeyHex`, nunca retornado em JSON) |
| `role` | TEXT | `NOT NULL CHECK (role IN ('HOST', 'GUEST'))` |
| `created_at` | TEXT | `NOT NULL DEFAULT (datetime('now'))` |

### Tabela `spaces`
| Coluna | Tipo | Constraints |
|---|---|---|
| `id` | INTEGER | `PRIMARY KEY AUTOINCREMENT` |
| `host_id` | INTEGER | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` |
| `title` | TEXT | `NOT NULL` |
| `description` | TEXT | `NOT NULL` |
| `location` | TEXT | `NOT NULL` |
| `price_per_night` | REAL | `NOT NULL CHECK (price_per_night > 0)` |
| `amenities` | TEXT | `NOT NULL DEFAULT '[]'` (JSON array) |
| `image_url` | TEXT | `NOT NULL` |
| `created_at` | TEXT | `NOT NULL DEFAULT (datetime('now'))` |
| `updated_at` | TEXT | `NOT NULL DEFAULT (datetime('now'))` |

### Tabela `bookings`
| Coluna | Tipo | Constraints |
|---|---|---|
| `id` | INTEGER | `PRIMARY KEY AUTOINCREMENT` |
| `space_id` | INTEGER | `NOT NULL REFERENCES spaces(id) ON DELETE CASCADE` |
| `guest_id` | INTEGER | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` |
| `check_in` | TEXT | `NOT NULL` (`YYYY-MM-DD`) |
| `check_out` | TEXT | `NOT NULL` (`YYYY-MM-DD`, `CHECK (check_out > check_in)`) |
| `nights` | INTEGER | `NOT NULL CHECK (nights > 0)` |
| `total_price` | REAL | `NOT NULL CHECK (total_price > 0)` |
| `status` | TEXT | `NOT NULL DEFAULT 'CONFIRMED' CHECK (status IN ('CONFIRMED', 'CANCELLED'))` |
| `created_at` | TEXT | `NOT NULL DEFAULT (datetime('now'))` |
| `cancelled_at` | TEXT | `NULL` |

**Índices:**
- `idx_spaces_host_id ON spaces(host_id)`
- `idx_spaces_location ON spaces(location)`
- `idx_bookings_space_status_dates ON bookings(space_id, status, check_in, check_out)`
- `idx_bookings_guest_id ON bookings(guest_id)`

---

## 3. Contratos e Interfaces

### 3.1. Endpoints da API REST

#### Autenticação (`/api/auth`)
- `POST /api/auth/register` — `{ name, email, password, role: 'HOST' | 'GUEST' }` → `201` `{ token, user }` | `400` validação | `409` e-mail duplicado
- `POST /api/auth/login` — `{ email, password }` → `200` `{ token, user }` | `401` credenciais inválidas
- `GET /api/auth/me` (Bearer JWT) → `200` `{ user }` | `401` sem token/inválido
- `POST /api/auth/logout` (Bearer JWT) → `200` `{ message }`

#### Espaços (`/api/spaces` e `/api/host/spaces`)
- `GET /api/spaces?location=&amenities=&checkIn=&checkOut=` → `200` `{ spaces: SpaceDTO[] }`
  - Quando `checkIn` e `checkOut` são informados, aplica filtro SQL `NOT EXISTS (SELECT 1 FROM bookings b WHERE b.space_id = s.id AND b.status = 'CONFIRMED' AND b.check_in < ? AND b.check_out > ?)`.
- `GET /api/spaces/:id` → `200` `{ space, bookedRanges }` | `404`
- `GET /api/host/spaces` (Bearer JWT + `HOST`) → `200` `{ spaces }` | `401` | `403`
- `POST /api/spaces` (Bearer JWT + `HOST`, `multipart/form-data`, campo `image` obrigatório) → `201` `{ space }` | `400` | `401` | `403` | `413`
- `PUT /api/spaces/:id` (Bearer JWT + `HOST` proprietário) → `200` `{ space }` | `403` se `space.host_id !== req.user.userId` (anti-IDOR) | `404`
- `DELETE /api/spaces/:id` (Bearer JWT + `HOST` proprietário) → `200` `{ message }` | `403` anti-IDOR | `404`

#### Reservas (`/api/bookings`)
- `POST /api/bookings` (Bearer JWT) — `{ spaceId, checkIn, checkOut }`
  - Executa atomicamente em transação `BEGIN IMMEDIATE`:
    1. Valida existência do espaço (`404`) e impede auto-reserva do anfitrião (`400`).
    2. Verifica sobreposição (`status = 'CONFIRMED' AND check_in < new.check_out AND check_out > new.check_in`). Se houver conflito → `ROLLBACK` e retorna `409 Conflict`.
    3. Calcula `nights` e `totalPrice = nights × price_per_night`, grava `status = 'CONFIRMED'`, `COMMIT` e retorna `201 Created`.
- `GET /api/bookings/me` (Bearer JWT) → `200` `{ active: BookingDTO[], history: BookingDTO[] }`
  - `active`: `status === 'CONFIRMED'` e `checkOut >= today`
  - `history`: `status === 'CANCELLED'` ou `checkOut < today`
- `PATCH /api/bookings/:id/cancel` (Bearer JWT, proprietário da reserva) → `200` `{ booking }` | `403` anti-IDOR | `400` já cancelada ou passada | `404`

#### Saúde (`/api/health`)
- `GET /api/health` → `200` `{ status: 'ok', service: 'spacehub-api' }` (usado no `HEALTHCHECK` Docker e plataformas em nuvem).

### 3.2. Camada de Storage Desacoplada (`backend/src/storage/`)
```ts
export interface StorageService {
  saveImage(image: ValidatedImage): Promise<string>;
  deleteImage(imageUrl: string): Promise<void>;
}
```
- `LocalDiskStorageService`: grava arquivos validados em `UPLOAD_DIR` com nome UUID e retorna `/uploads/<uuid>.<ext>`.
- `Cloudinary` / `S3`: acoplável via factory `createStorageService(STORAGE_DRIVER)` sem alterar `SpaceService` ou `SpaceController`.

---

## 4. Fluxo de Dados e Tratamento de Erros

- Todas as rotas usam `try/catch` encaminhando exceções via `next(error)` para o middleware global `errorMiddleware.ts` (`RNF-004`).
- `AppError` padroniza respostas `{ error: { code, message, details? } }`.
- `MulterError` (`LIMIT_FILE_SIZE`) é convertido em `413 Payload Too Large` com mensagem amigável.
- Erros inesperados retornam `500 INTERNAL_SERVER_ERROR` sem expor stack trace ou detalhes internos ao cliente.

---

## 5. Empacotamento para Produção com Docker

### 5.1. `backend/Dockerfile` (Multi-stage + Non-root)
- **Stage 1 (`builder`):** `node:22-alpine` (ou `node:24-alpine` com suporte estável a `node:sqlite`), instala dependências (`npm ci`), executa `npm run typecheck`.
- **Stage 2 (`runner`):** imagem enxuta `node:22-alpine`, copia `package*.json`, instala apenas dependências de produção (`npm ci --omit=dev` + `tsx`), copia `src/`, cria diretórios `/app/data` e `/app/uploads` com `chown -R node:node`, define `USER node` (non-root), expõe porta `3333` e configura `HEALTHCHECK` em `http://localhost:3333/api/health`.

### 5.2. `frontend/Dockerfile` (Multi-stage + Non-root)
- **Stage 1 (`builder`):** `node:22-alpine`, executa `npm ci` e `npm run build` gerando `/app/dist` (aceita `ARG VITE_API_URL` em tempo de build, padrão vazio para usar o proxy reverso Nginx `/api` e `/uploads`).
- **Stage 2 (`runner`):** `nginxinc/nginx-unprivileged:alpine` (executa nativamente como usuário non-root `nginx` na porta `8080`), copia `dist/` para `/usr/share/nginx/html` e `frontend/nginx.conf` configurando:
  - Fallback SPA (`try_files $uri $uri/ /index.html;`)
  - Proxy reverso `/api/` e `/uploads/` para `http://backend:3333`
  - `client_max_body_size 3m;` para suportar upload de imagens até 2MB com overhead multipart.

### 5.3. `docker-compose.yml` (Raiz do Projeto)
- Orquestra os serviços `backend` e `frontend` em rede interna `spacehub_net`.
- Carrega variáveis sensíveis exclusivamente via `.env` (documentado em `.env.example` na raiz e ignorado no `.gitignore` — `RNF-002`, `RI-003`).
- Volumes persistentes nomeados:
  - `spacehub_db_data:/app/data` (persistência do arquivo SQLite + WAL)
  - `spacehub_uploads:/app/uploads` (persistência das fotos enviadas pelos anfitriões)
- `frontend` depende de `backend` com `condition: service_healthy`.

---

## 6. Estratégia de Testabilidade e Matriz 50/50

Injeção de dependência via `createApp({ config, storageService })` permite rodar testes isolados com SQLite `:memory:` e diretório temporário de upload sem tocar no banco de produção.

| Domínio | Cenários Válidos (50%) | Cenários Inválidos / Limites / Ataques (50%) |
|---|---|---|
| **Overbooking e Concorrência (`RF-004`, `RI-001`)** | Reserva em período livre (`201`, `nights × price_per_night`); reserva em intervalo adjacente (`check_out == next.check_in`) | Sobreposição parcial/total (`409`); disparo simultâneo `Promise.all` (exatamente 1 `201` e demais `409`); `check_out <= check_in` (`400`); data no passado (`400`) |
| **Controle de Papéis (`RF-001`, `RI-002`)** | Cadastro/login `HOST` e `GUEST` com JWT válido; `HOST` acessa `/api/host/spaces` e cria espaços | Rota protegida sem token (`401`); token adulterado (`401`); `GUEST` tentando criar espaço (`403`); `GUEST` acessando `/api/host/spaces` (`403`) |
| **Anti-IDOR (`RF-002`, `RF-005`, `RI-002`)** | `HOST A` edita/exclui o próprio espaço (`200`); `GUEST A` cancela a própria reserva futura (`200`) | `HOST B` tentando `PUT`/`DELETE` no espaço do `HOST A` (`403`); `GUEST B` tentando cancelar reserva do `GUEST A` (`403`) |
| **Validação de Upload (`RF-002`, `RNF-003`, `RI-005`)** | Upload legítimo de `PNG`, `JPEG` e `WEBP` <= 2MB persistido e servido via `/uploads/` | Arquivo ausente (`400`); executável/script disfarçado de `.png`/`.jpg` falhando em *magic bytes* (`400`); MIME `text/html` (`400`); arquivo > 2MB (`413`) |
| **Segurança e Busca (`RF-003`, `RI-003`, `RI-005`)** | Busca por cidade, comodidades e datas livres excluindo espaços ocupados | Payload de SQL Injection (`' OR '1'='1`) em `location` neutralizado; ausência garantida de `password_hash` em respostas JSON |
