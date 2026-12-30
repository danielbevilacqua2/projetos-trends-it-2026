# Matriz de Rastreabilidade e Casos de Teste — Connect Hub

## 1. Matriz de Rastreabilidade (100% dos Requisitos Cobertos)

| ID Requisito | Descrição Resumida | Fluxo / Camada | Casos de Teste Vinculados |
|---|---|---|---|
| `RF-001` | Cadastro de usuários com hash de senha e e-mail único | Auth API / DB | `CT-001`, `CT-002`, `CT-003` |
| `RF-002` | Login e emissão de JWT com erro genérico `401` | Auth API / UI | `CT-004`, `CT-005`, `CT-018`, `CT-019` |
| `RF-003` | Proteção de rotas (JWT Bearer) e isolamento entre usuários | Middleware / UI / Contacts | `CT-006`, `CT-007`, `CT-013`, `CT-019` |
| `RF-004` | CRUD completo de contatos persistido em SQLite com FK | Contacts API / UI / DB | `CT-008`, `CT-009`, `CT-010`, `CT-011`, `CT-012` |
| `RF-005` | UX de integração (loading anti-duplo-clique, sucesso e erro) | Frontend SPA | `CT-018`, `CT-019` |
| `RNF-001` | Arquitetura em camadas no backend | Estrutura Backend | Validado em revisão estática + `CT-001`..`CT-017` |
| `RNF-002` | Segurança (scrypt, JWT, CORS, SQL parametrizado, `.env`) | Security Services / App | `CT-001`, `CT-004`, `CT-006`, `CT-015`, `CT-020` |
| `RNF-003` | Resiliência e tratamento global de erros | `errorMiddleware` | `CT-017` |
| `RNF-004` | Prontidão para publicação e variáveis configuráveis | `env.ts` / `README.md` | `CT-020` |
| `RI-001` *(Inverso)* | Nunca salvar senha em texto puro nem expor `password_hash` | `passwordService` / `authService` | `CT-001`, `CT-014` |
| `RI-002` *(Inverso)* | Nunca permitir acesso privado sem JWT válido | `authMiddleware` | `CT-006`, `CT-007` |
| `RI-003` *(Inverso)* | Nunca permitir IDOR ou forjamento de `user_id` | `contactService` / `contactRepository` | `CT-008`, `CT-013` |
| `RI-004` *(Inverso)* | Nunca versionar `.env` nem rodar produção sem `JWT_SECRET` | `.gitignore` / `env.ts` | `CT-020` |
| `RI-005` *(Inverso)* | Nunca permitir SQL Injection ou registros órfãos | `database.ts` / Repositories | `CT-015`, `CT-016` |

---

## 2. Casos de Teste (Regra 50/50 — Positivos vs. Negativos/Inversos)

| ID | Requisito / Cenário | Pré-condições | Dados de Entrada | Procedimento (Passos) | Resultado Esperado | Status |
|---|---|---|---|---|---|---|
| `CT-001` | `RF-001` / `RI-001` — Cadastro válido | Banco limpo | `{ name: "Maria Silva", email: "Maria.Silva@Example.com", password: "SenhaForte123" }` | 1. `POST /api/auth/register` 2. Inspecionar JSON e tabela `users` | HTTP `201`, e-mail normalizado em minúsculas, `token` retornado, sem `password_hash`; senha em hash salgado no SQLite | **Aprovado** |
| `CT-002` | `RF-001` — E-mail duplicado (case-insensitive) | `maria@example.com` cadastrada | `{ name: "Outra Maria", email: "MARIA@example.com", password: "OutraSenha123" }` | 1. `POST /api/auth/register` com mesmo e-mail em maiúsculas | HTTP `409 Conflict`, código `EMAIL_ALREADY_EXISTS` | **Aprovado** |
| `CT-003` | `RF-001` — Validação de limites no cadastro | Banco limpo | `{ name: "A", email: "email-invalido", password: "1234567" }` | 1. `POST /api/auth/register` | HTTP `400 Bad Request` com `details` para `name`, `email` e `password` | **Aprovado** |
| `CT-004` | `RF-002` — Login válido | Usuário `carlos@example.com` cadastrado | `{ email: "CARLOS@example.com", password: "Segredo2026" }` | 1. `POST /api/auth/login` | HTTP `200 OK`, retorna `token` JWT válido e `user` público sem `password_hash` | **Aprovado** |
| `CT-005` | `RF-002` — Credenciais inválidas | Usuário cadastrado | Senha incorreta e e-mail inexistente | 1. `POST /api/auth/login` para ambos os casos | HTTP `401 Unauthorized` com mensagem genérica idêntica `"E-mail ou senha inválidos."` | **Aprovado** |
| `CT-006` | `RF-003` / `RI-002` — Rotas privadas sem token | API ativa | Sem header `Authorization` | 1. `GET /api/auth/me` 2. `GET /api/contacts` 3. `POST /api/contacts` | Todas retornam HTTP `401 Unauthorized` | **Aprovado** |
| `CT-007` | `RF-003` / `RI-002` — Token malformado, assinatura errada e expirado | Usuário cadastrado | Bearer inválido, JWT de outro segredo, JWT com `exp` no passado | 1. `GET /api/contacts` com cada token | Todas retornam HTTP `401 Unauthorized` | **Aprovado** |
| `CT-008` | `RF-004` / `RI-003` — Criar contato ignorando `user_id` forjado | Usuário autenticado | `{ name: "Fernanda Costa", ..., user_id: 999 }` | 1. `POST /api/contacts` com Bearer válido | HTTP `201`, contato salvo com `user_id` do token JWT (ignorando `999`) | **Aprovado** |
| `CT-009` | `RF-004` — Listar e buscar contatos | Contato salvo para o usuário | `?search=Tech` | 1. `GET /api/contacts?search=Tech` | HTTP `200`, retorna apenas contatos do usuário que casam com a busca | **Aprovado** |
| `CT-010` | `RF-004` — Atualizar contato próprio | Contato existente do usuário | `{ name: "Fernanda Costa Silva", company: "Tech Corp — VP" }` | 1. `PUT /api/contacts/:id` | HTTP `200`, contato atualizado e persistido no SQLite | **Aprovado** |
| `CT-011` | `RF-004` — Excluir contato próprio | Contato existente do usuário | `:id` válido do próprio usuário | 1. `DELETE /api/contacts/:id` 2. `GET /api/contacts` | HTTP `204 No Content`; lista subsequente não contém o contato | **Aprovado** |
| `CT-012` | `RF-004` — Validação de contato inválido | Usuário autenticado | `{ name: " ", email: "invalido" }` | 1. `POST /api/contacts` | HTTP `400 Bad Request` com `details.name` e `details.email` | **Aprovado** |
| `CT-013` | `RF-003` / `RI-003` — Anti-IDOR entre Usuário A e Usuário B | Usuário A e Usuário B cadastrados; contato pertence a B | Token de A tentando acessar `:id` de B | 1. `GET`, `PUT` e `DELETE /api/contacts/:idB` com token de A 2. `GET` com token de B | Todas as tentativas de A retornam HTTP `404`; contato de B segue intacto | **Aprovado** |
| `CT-014` | `RI-001` — Verificação de hash salgado e não exposição | Serviço de senha e banco | `"MinhaSenha@2026"` | 1. Gerar dois hashes da mesma senha 2. Validar `verifyPassword` 3. Conferir JSONs da API | Hashes distintos (salt aleatório), nunca iguais ao texto puro, jamais presentes nos JSONs | **Aprovado** |
| `CT-015` | `RI-005` — Proteção contra SQL Injection | Usuário e contato cadastrados | `"' OR '1'='1"` em login e em `?search=` | 1. `POST /api/auth/login` 2. `GET /api/contacts?search=...` | Login rejeitado (`400`/`401`); busca retorna `[]` sem erro ou vazamento | **Aprovado** |
| `CT-016` | `RI-005` — Integridade referencial SQLite (sem órfãos) | Banco inicializado | `INSERT INTO contacts` com `user_id = 99999` | 1. Verificar `PRAGMA foreign_keys` 2. Tentar inserir contato órfão | `foreign_keys = 1`; SQLite lança `FOREIGN KEY constraint failed` | **Aprovado** |
| `CT-017` | `RNF-003` — Resiliência a JSON malformado e ID inválido | Usuário autenticado | `'{"name": "quebrado"'` e `GET /api/contacts/abc` | 1. Enviar JSON inválido 2. Enviar ID não numérico | Ambos retornam HTTP `400` estruturado sem derrubar o servidor | **Aprovado** |
| `CT-018` | `RF-005` / `RF-002` — Loading anti-duplo-clique e navegação | Frontend renderizado sem token | Credenciais válidas com `fetch` pendente | 1. Preencher login e clicar em entrar 2. Verificar botão disabled 3. Resolver promessa | Botão fica `disabled` com texto `"Autenticando..."`; ao resolver, exibe Dashboard e contatos | **Aprovado** |
| `CT-019` | `RF-005` / `RF-003` — Erro `401` no login e expiração de sessão | Frontend com erro `401` e com token expirado salvo | Resposta `401` da API | 1. Testar erro no login 2. Renderizar com token expirado no `localStorage` | Exibe alerta legível; em sessão expirada limpa token e redireciona para tela de login | **Aprovado** |
| `CT-020` | `RNF-004` / `RI-004` — Validação de `.env` em produção e `.gitignore` | `loadEnv()` e repositório | `NODE_ENV=production` sem `JWT_SECRET` ou curto | 1. Invocar `loadEnv` 2. Verificar `.gitignore` e `.env.example` | `loadEnv` lança erro explícito; `.env` ignorado no Git e `.env.example` documentado | **Aprovado** |
