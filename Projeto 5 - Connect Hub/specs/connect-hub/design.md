# Design Técnico — Connect Hub (API e Integração Full-Stack)

## 1. Stack Tecnológica e Justificativa
Alinhado ao padrão dos projetos anteriores do workspace e otimizado para execução local, testes automatizados rápidos e deploy em nuvem:
- **Backend:** Node.js (ESM) + TypeScript + Express 4 + `node:sqlite` (`DatabaseSync` nativo do Node.js, sem dependência de compilação C++ no Windows) + `node:crypto` (`scrypt` + `timingSafeEqual`) + `jsonwebtoken` + `cors` + `dotenv`.
- **Frontend:** React 19 + TypeScript + Vite + `lucide-react` + CSS modularizado com tema moderno e responsivo.
- **Testes:** Vitest + Supertest (backend: unidade + integração real contra SQLite `:memory:`) e Vitest + React Testing Library + jsdom (frontend).

---

## 2. Arquitetura em Camadas (RNF-001)

```text
Projeto 5 - Connect Hub/
├── package.json                     # Scripts raiz (dev, test, build, install:all)
├── .gitignore                       # Ignora .env, node_modules, dist, *.db
├── README.md                        # Documentação local + deploy + arquitetura
├── specs/connect-hub/               # requirements.md, design.md, tasks.md
├── backend/
│   ├── .env.example                 # Template seguro de variáveis de ambiente
│   ├── package.json
│   ├── tsconfig.json
│   ├── vitest.config.ts
│   └── src/
│       ├── config/env.ts            # Leitura e validação de variáveis de ambiente
│       ├── db/database.ts           # Conexão SQLite, PRAGMA foreign_keys = ON e migrations
│       ├── errors/AppError.ts       # Classe de erro de domínio (statusCode, code, details)
│       ├── middlewares/
│       │   ├── authMiddleware.ts    # Validação JWT Bearer -> req.user
│       │   └── errorMiddleware.ts   # Middleware global de erros + 404 handler
│       ├── repositories/
│       │   ├── userRepository.ts    # Queries SQL parametrizadas para users
│       │   └── contactRepository.ts # Queries SQL parametrizadas para contacts (sempre filtradas por user_id)
│       ├── services/
│       │   ├── passwordService.ts   # Hash scrypt + verificação timingSafeEqual
│       │   ├── tokenService.ts      # Sign e verify JWT
│       │   ├── authService.ts       # Regras de cadastro, login e validação
│       │   └── contactService.ts    # Regras de CRUD e validação de contatos
│       ├── controllers/
│       │   ├── authController.ts    # Adaptador HTTP <-> authService
│       │   └── contactController.ts # Adaptador HTTP <-> contactService
│       ├── routes/
│       │   ├── authRoutes.ts        # /api/auth/*
│       │   └── contactRoutes.ts     # /api/contacts/* (protegidas por authMiddleware)
│       ├── app.ts                   # Factory createApp({ db, config }) para produção e testes
│       └── server.ts                # Bootstrap, carregamento de .env e graceful shutdown
└── frontend/
    ├── .env.example                 # VITE_API_URL
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    └── src/
        ├── types/index.ts           # Tipos User, Contact, AuthResponse, ApiError
        ├── services/api.ts          # Cliente HTTP (Authorization Bearer, parsing de erro, callback 401)
        ├── context/AuthContext.tsx  # Estado da sessão, login, register, logout, persistência localStorage
        ├── components/
        │   ├── AuthForm.tsx         # Tela de Login e Cadastro com alternância e validações
        │   ├── ContactFormModal.tsx # Modal de criação/edição de contato com loading
        │   ├── ContactList.tsx      # Lista/grid de contatos com busca e confirmação de exclusão
        │   └── AlertBanner.tsx      # Feedback acessível de erro/sucesso
        ├── pages/
        │   ├── AuthPage.tsx         # Rota pública de autenticação
        │   └── DashboardPage.tsx    # Rota privada principal (protegida)
        ├── App.tsx                  # Roteamento protegido (AuthPage vs DashboardPage)
        ├── styles.css               # Design system limpo, responsivo e acessível
        └── main.tsx
```

---

## 3. Modelo de Dados Relacional SQL (RF-001, RF-004, RI-005)

O banco executa obrigatoriamente `PRAGMA foreign_keys = ON;` imediatamente após abrir a conexão.

### Tabela `users`
```sql
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL CHECK(length(trim(name)) >= 2),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);
```

### Tabela `contacts`
```sql
CREATE TABLE IF NOT EXISTS contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  name TEXT NOT NULL CHECK(length(trim(name)) >= 2),
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  company TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_contacts_user_id ON contacts(user_id);
```

**Garantias de Integridade:**
- `users.email` possui constraint `UNIQUE` no banco (além da checagem no serviço), evitando condições de corrida.
- `contacts.user_id` possui `FOREIGN KEY ... ON DELETE CASCADE` com `PRAGMA foreign_keys = ON`, bloqueando qualquer tentativa de inserir um contato órfão (`RI-005`).
- Todas as queries usam placeholders `?` do `DatabaseSync.prepare()` (`RI-005`).

---

## 4. Contratos da API REST

### Formato Padrão de Erro
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dados inválidos.",
    "details": {
      "email": "Informe um e-mail válido."
    }
  }
}
```

### Endpoints Públicos
| Método | Rota | Payload | Sucesso | Erros |
|---|---|---|---|---|
| `GET` | `/api/health` | — | `200` `{ status: "ok", timestamp }` | — |
| `POST` | `/api/auth/register` | `{ name, email, password }` | `201` `{ token, user: { id, name, email, created_at } }` | `400` (validação), `409` (e-mail já cadastrado) |
| `POST` | `/api/auth/login` | `{ email, password }` | `200` `{ token, user: { id, name, email, created_at } }` | `400` (validação), `401` (`"E-mail ou senha inválidos"`) |

### Endpoints Privados (Exigem `Authorization: Bearer <JWT>`)
| Método | Rota | Payload / Query | Sucesso | Erros |
|---|---|---|---|---|
| `GET` | `/api/auth/me` | — | `200` `{ user: { id, name, email, created_at } }` | `401` |
| `GET` | `/api/contacts` | `?search=texto` (opcional) | `200` `{ contacts: Contact[] }` | `401` |
| `GET` | `/api/contacts/:id` | — | `200` `{ contact: Contact }` | `400` (ID inválido), `401`, `404` (inexistente ou de outro usuário) |
| `POST` | `/api/contacts` | `{ name, email?, phone?, company?, notes? }` | `201` `{ contact: Contact }` | `400`, `401` |
| `PUT` | `/api/contacts/:id` | `{ name, email?, phone?, company?, notes? }` | `200` `{ contact: Contact }` | `400`, `401`, `404` (inexistente ou de outro usuário) |
| `DELETE` | `/api/contacts/:id` | — | `204 No Content` | `400`, `401`, `404` (inexistente ou de outro usuário) |

---

## 5. Segurança e Fluxo de Autenticação (RNF-002, RI-001..RI-004)
1. **Hash de Senha:** `crypto.scryptSync(password, salt, 64)` armazenado como `<saltHex>:<derivedKeyHex>`. Comparação com `crypto.timingSafeEqual`.
2. **Sanitização de Usuário:** Função `toPublicUser(row)` projeta explicitamente `{ id, name, email, created_at }`, garantindo que `password_hash` jamais trafegue em nenhuma camada acima do `authService` (`RI-001`).
3. **JWT:** Payload `{ sub: user.id, email: user.email }`, assinado com `HS256` usando `JWT_SECRET` e `expiresIn: JWT_EXPIRES_IN`. Em `NODE_ENV=production`, a inicialização falha imediatamente se `JWT_SECRET` não estiver definido ou tiver menos de 16 caracteres (`RI-004`).
4. **Anti-IDOR:** Toda query de leitura, edição e exclusão de contato inclui `WHERE id = ? AND user_id = ?` usando `req.user.id` extraído do JWT (`RI-003`).
5. **CORS:** Configurado explicitamente via `CORS_ORIGIN` (suporta lista separada por vírgula).

---

## 6. Fluxo de Dados e Tratamento de Erros (RNF-003, RF-005)
- **Backend:** Todos os handlers de rota usam `asyncHandler` encaminhando exceções para `errorMiddleware`. Erros `AppError` retornam seu `statusCode` e mensagem segura; erros inesperados (ex.: falha de banco) são logados sem vazar stack trace para o cliente e retornam `500 Internal Server Error`. JSON malformado no body retorna `400 Bad Request`.
- **Frontend:** O cliente `api.ts` centraliza headers, `Authorization: Bearer <token>`, tratamento de erro de rede (`"Não foi possível conectar ao servidor..."`) e interceptação de `401` para encerrar sessão expirada e redirecionar automaticamente para a tela de login. Botões de submit/delete exibem spinner e ficam `disabled` durante chamadas ativas.

---

## 7. Estratégia de Testabilidade (Modelo V)
- `createApp({ db, config })` permite injetar um `DatabaseSync(':memory:')` limpo a cada suite de testes, garantindo testes determinísticos e isolados.
- **Testes Unitários (Caixa Branca):** `passwordService`, `tokenService`, validadores de auth e contatos.
- **Testes de Integração (API + SQLite Real):** Fluxos positivos e negativos (50/50): cadastro, duplicidade `409`, login, credenciais inválidas `401`, rotas sem token/token inválido/expirado `401`, CRUD completo, isolamento entre Usuário A e Usuário B (`RI-003`), tentativa de SQL Injection (`RI-005`), integridade de FK (`RI-005`), ausência de `password_hash` em todas as respostas (`RI-001`).
- **Testes de Frontend:** Renderização de tela pública sem token, fluxo de login/cadastro com erro e loading, proteção de rota, CRUD e redirecionamento ao receber `401`.
