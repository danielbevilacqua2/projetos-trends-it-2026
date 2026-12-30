# Connect Hub — API e Integração Full-Stack

Aplicação full-stack para gestão segura de contatos/conexões com autenticação de usuários, proteção de rotas via **JWT**, senhas protegidas por hash criptográfico (`scrypt` + salt único) e persistência relacional em **SQLite** com integridade referencial (`PRAGMA foreign_keys = ON`).

---

## Arquitetura do Projeto

```text
Projeto 5 - Connect Hub/
├── specs/connect-hub/       # Especificação SDD (requirements.md, design.md, tasks.md)
├── backend/                 # API REST em camadas (routes, controllers, services, repositories, middlewares, db, config)
│   ├── .env.example         # Variáveis de ambiente documentadas
│   └── src/
└── frontend/                # SPA React + TypeScript + Vite
    ├── .env.example         # URL configurável da API
    └── src/
```

### Garantias de Segurança Implementadas
- **Hash de Senha (`scrypt` + `timingSafeEqual`):** Senhas nunca são armazenadas em texto puro e `password_hash` nunca é retornado pela API (`RI-001`).
- **Autenticação JWT:** Rotas privadas exigem `Authorization: Bearer <token>` válido e não expirado (`RI-002`).
- **Isolamento por Usuário (Anti-IDOR):** Todas as queries de leitura, edição e exclusão filtram por `id = ? AND user_id = ?`, usando exclusivamente o `user_id` extraído do JWT (`RI-003`).
- **Segredos Fora do Git:** `.env` está listado no `.gitignore`; em `NODE_ENV=production`, a API recusa iniciar sem `JWT_SECRET` forte (`RI-004`).
- **Integridade SQL:** 100% das queries são parametrizadas e `PRAGMA foreign_keys = ON` impede registros órfãos (`RI-005`).

---

## Execução Local

### 1. Pré-requisitos
- **Node.js 22.5+** (testado em Node.js 26 com `node:sqlite` nativo).

### 2. Instalar dependências
```bash
npm run install:all
```

### 3. Configurar variáveis de ambiente
Copie os arquivos de exemplo e ajuste conforme necessário:

```bash
# Backend
copy backend\.env.example backend\.env

# Frontend
copy frontend\.env.example frontend\.env
```

Principais variáveis:
- `PORT`: Porta da API (padrão `3001`).
- `DB_PATH`: Caminho do arquivo SQLite (padrão `./data/connect-hub.db`).
- `JWT_SECRET`: Chave secreta forte para assinatura dos tokens JWT (obrigatória em produção).
- `JWT_EXPIRES_IN`: Prazo de expiração do token (ex.: `24h`).
- `CORS_ORIGIN`: Origem(ns) permitida(s) pelo CORS (ex.: `http://localhost:5173`).
- `VITE_API_URL`: URL da API consumida pelo frontend (ex.: `http://localhost:3001`).

### 4. Iniciar aplicação (API + Frontend)
```bash
npm run dev
```
- **Frontend:** `http://localhost:5173`
- **API:** `http://localhost:3001/api/health`

---

## Testes e Build

```bash
# Executar toda a suíte (Backend + Frontend)
npm test

# Typecheck do backend + build de produção do frontend
npm run build
```

---

## Guia de Deploy em Nuvem

1. **Backend (Render, Railway, Fly.io ou VPS):**
   - Defina `NODE_ENV=production`, `PORT`, `JWT_SECRET` (chave aleatória forte com 32+ chars), `JWT_EXPIRES_IN`, `CORS_ORIGIN` (domínio público do frontend) e `DB_PATH` apontando para um volume persistente.
   - Comando de inicialização: `npm --prefix backend start`.
2. **Frontend (Vercel, Netlify ou Cloudflare Pages):**
   - Diretório raiz: `frontend`
   - Variável de ambiente: `VITE_API_URL=https://sua-api.com`
   - Build command: `npm run build` | Output directory: `dist`
