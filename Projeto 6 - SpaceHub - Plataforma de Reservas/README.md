# SpaceHub — Plataforma de Reservas de Espaços

Plataforma full-stack de reservas de espaços (imóveis, coworkings e ambientes profissionais) conectando **Anfitriões (`HOST`)** e **Hóspedes (`GUEST`)** sobre banco SQLite relacional, com bloqueio transacional anti-overbooking, autenticação JWT e upload seguro de imagens.

## Funcionalidades Implementadas

- **RF-001 (Contas e Papéis `HOST` / `GUEST`):** Cadastro, login, logout e `/api/auth/me` com senhas em `crypto.scrypt` + salt aleatório e autenticação JWT. RBAC estrito (`401 Unauthorized` / `403 Forbidden`).
- **RF-002 (Painel do Anfitrião):** CRUD completo de espaços exclusivo para o `HOST` dono (proteção anti-IDOR), com upload real de imagem (`JPG`, `PNG` ou `WEBP`, até 2MB) validado por MIME type e *magic bytes*.
- **RF-003 (Busca Dinâmica e Disponibilidade Real):** Filtro por localização, comodidades e intervalo de datas (`checkIn` / `checkOut`), excluindo diretamente no SQL espaços com reservas `CONFIRMED` sobrepostas.
- **RF-004 (Motor de Reserva Atômica / Anti-Overbooking):** Transação `BEGIN IMMEDIATE` no SQLite verificando `existing.check_in < new.check_out AND existing.check_out > new.check_in`, calculando `noites × preço_por_noite` no servidor e retornando `409 Conflict` em qualquer sobreposição ou disputa concorrente.
- **RF-005 (Painel do Hóspede):** Visualização de **Reservas Ativas** e **Histórico** (passadas ou canceladas), com cancelamento de reservas futuras liberando imediatamente as datas.

## Como Executar Localmente

### 1. Instalar dependências
```bash
npm run install:all
```

### 2. Configurar variáveis de ambiente
Copie os arquivos de exemplo (não versionar `.env`):
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### 3. Iniciar Backend e Frontend em desenvolvimento
```bash
npm run dev
```
- **API:** `http://localhost:3333` (Healthcheck: `GET /api/health`)
- **Frontend:** `http://localhost:5173`

### 4. Executar Testes e Build
```bash
npm test
npm run build
```

## Publicação em Nuvem e Produção com Docker

### Docker Compose (Recomendado — Multi-Stage + Non-Root)
1. Copie o arquivo de ambiente da raiz e defina um `JWT_SECRET` forte:
```bash
cp .env.example .env
```
2. Suba os containers com volumes persistentes para o banco SQLite (`spacehub_db_data`) e uploads (`spacehub_uploads`):
```bash
docker compose up -d --build
```
- **Aplicação Web (Nginx non-root + proxy `/api` e `/uploads`):** `http://localhost:8080`
- **API Direta (Node.js non-root):** `http://localhost:3333/api/health`

### Deploy em PaaS (Render / Vercel)
- **Backend (Render / Railway):** O arquivo `render.yaml` já configura o serviço Node.js com healthcheck (`/api/health`), disco persistente para SQLite/uploads e `JWT_SECRET` gerado automaticamente. Para mídia em nuvem (Cloudinary/S3), basta implementar o driver na interface `StorageService` (`backend/src/storage/storageService.ts`) e definir `STORAGE_DRIVER=cloudinary` ou `s3`.
- **Frontend (Vercel / Netlify):** Root directory `frontend`, comando de build `npm run build`, output `dist`, e variável `VITE_API_URL` apontando para a URL pública da API (e adicionada em `CORS_ORIGIN` no backend).
