# Especificação de Requisitos — Connect Hub (API e Integração Full-Stack)

## 1. Visão Geral e Objetivo de Negócio
Construir uma aplicação full-stack profissional com autenticação de usuários, proteção de rotas privadas e persistência real em banco de dados relacional SQL. O sistema deve garantir que cada usuário autenticado gerencie seus próprios dados (Contatos/Conexões) com segurança, privacidade e feedback claro de integração entre cliente e servidor.

### Atores
- **Visitante (Não Autenticado):** Pode criar conta (`Cadastro`) ou autenticar-se (`Login`). Não tem acesso a nenhuma rota ou dado privado.
- **Usuário Autenticado:** Pode visualizar, buscar, criar, editar e excluir exclusivamente os seus próprios contatos/conexões, além de encerrar sua sessão (`Logout`).

### Escopo
- **Incluído:** Cadastro e login de usuários com senha criptografada (hash `scrypt` com salt aleatório por usuário), autenticação via JWT, proteção de rotas no frontend e backend, CRUD completo de Contatos/Conexões vinculados ao usuário autenticado em banco SQL relacional (SQLite nativo com `PRAGMA foreign_keys = ON`), tratamento de erros/loading na UI, variáveis de ambiente (`.env` e `.env.example`) e configuração pronta para publicação em nuvem.
- **Fora de Escopo (Não implementar nesta versão):** Recuperação de senha por e-mail, OAuth/login social, múltiplos níveis administrativos complexos (RBAC avançado) e upload de arquivos binários.

---

## 2. Requisitos Funcionais (RF)

### RF-001 — Cadastro de Usuários
O sistema deve permitir a criação de novas contas com:
- **Nome** (`name`): obrigatório, 2 a 100 caracteres após `trim()`.
- **E-mail** (`email`): obrigatório, formato válido, normalizado com `trim().toLowerCase()`, único no banco.
- **Senha** (`password`): obrigatória, mínimo de 8 caracteres (máximo de 128).

A senha deve ser armazenada exclusivamente como **hash** (`scrypt` com salt criptográfico único de 16 bytes).

- **Critério de Aceite 1 (Fluxo Principal):**
  - **Dado** que o usuário informa nome, e-mail inédito e senha válida (≥ 8 caracteres)
  - **Quando** submeter o formulário de cadastro
  - **Então** a conta deve ser criada no banco SQL com a senha em hash, retornando HTTP `201 Created` com os dados públicos do usuário (`id`, `name`, `email`, `created_at`) — sem nunca expor `password_hash` — e token JWT para autenticação imediata (ou redirecionamento fluido).
- **Critério de Aceite 2 (E-mail Duplicado):**
  - **Dado** que já existe uma conta cadastrada com o mesmo e-mail (mesmo com variação de maiúsculas/minúsculas)
  - **Quando** tentar cadastrar novamente
  - **Então** a API deve rejeitar com HTTP `409 Conflict` e a UI deve exibir mensagem clara ao usuário.
- **Critério de Aceite 3 (Validação de Campos):**
  - **Dado** nome vazio/curto, e-mail malformado ou senha com menos de 8 caracteres
  - **Quando** submeter o cadastro
  - **Então** a API deve rejeitar com HTTP `400 Bad Request` detalhando os erros por campo, sem criar registro no banco.

### RF-002 — Login e Autenticação com JWT
O sistema deve autenticar usuários cadastrados validando e-mail (normalizado) e senha contra o hash salvo usando comparação em tempo constante (`timingSafeEqual`), emitindo um **JSON Web Token (JWT)** assinado com `JWT_SECRET` (variável de ambiente) e prazo de expiração configurável (`JWT_EXPIRES_IN`, padrão `24h`).

- **Critério de Aceite 1 (Sucesso):**
  - **Dado** credenciais válidas
  - **Quando** o usuário fizer login
  - **Então** o sistema deve retornar HTTP `200 OK` com `{ token, user: { id, name, email, created_at } }`, autenticar a sessão no frontend e redirecionar para a área privada (`/dashboard`).
- **Critério de Aceite 2 (Credenciais Inválidas):**
  - **Dado** e-mail inexistente ou senha incorreta
  - **Quando** tentar autenticar
  - **Então** a API deve retornar HTTP `401 Unauthorized` com mensagem genérica segura (`"E-mail ou senha inválidos"`) e a UI deve exibir o erro sem travar ou limpar o e-mail digitado.

### RF-003 — Proteção de Rotas e Controle de Acesso (Autorização)
Todas as rotas de negócio (`/api/contacts`, `/api/auth/me`) e páginas privadas do frontend devem exigir autenticação válida via header `Authorization: Bearer <token>`. Além disso, cada usuário só pode visualizar, editar e excluir **os próprios registros**.

- **Critério de Aceite 1 (Não Autenticado / Token Inválido ou Expirado):**
  - **Dado** um visitante sem token, com header malformado ou com token expirado/assinatura inválida
  - **Quando** tentar acessar uma rota privada na API ou na UI
  - **Então** a API deve bloquear com HTTP `401 Unauthorized` e a UI deve limpar a sessão e redirecionar para a tela de login informando que a sessão expirou ou requer autenticação.
- **Critério de Aceite 2 (Isolamento entre Usuários — Anti-IDOR):**
  - **Dado** o Usuário A autenticado tentando acessar (`GET`), editar (`PUT`) ou excluir (`DELETE`) um contato pertencente ao Usuário B
  - **Quando** enviar a requisição com o ID do registro do Usuário B
  - **Então** a API deve negar a operação retornando HTTP `404 Not Found` (não revelando existência de registro de terceiros), mantendo o registro do Usuário B intacto no banco.

### RF-004 — CRUD Completo com Persistência Relacional SQL
O usuário autenticado deve conseguir **Criar, Listar (com busca textual), Visualizar, Atualizar e Excluir** seus registros de Contatos/Conexões, cada um contendo:
- `name` (obrigatório, 2 a 100 caracteres após `trim()`)
- `email` (opcional, se informado deve ter formato válido, até 150 caracteres)
- `phone` (opcional, até 30 caracteres)
- `company` (opcional — empresa/cargo, até 120 caracteres)
- `notes` (opcional — notas, até 1000 caracteres)
- `user_id` (obrigatório, preenchido exclusivamente a partir do JWT autenticado — nunca aceito do corpo da requisição — vinculado por `FOREIGN KEY` à tabela `users`)
- `created_at` e `updated_at` (ISO-8601 UTC gerados pelo servidor)

- **Critério de Aceite 1 (Persistência):**
  - **Dado** um usuário autenticado
  - **Quando** criar, editar ou excluir um contato na interface
  - **Então** a operação deve ser persistida no banco SQL, refletida imediatamente na lista após resposta da API e permanecer salva ao recarregar a página.
- **Critério de Aceite 2 (Exclusão Segura):**
  - **Dado** que o usuário clica em excluir um contato
  - **Quando** confirmar a exclusão na interface
  - **Então** a API deve remover o registro (`204 No Content`) e atualizar a lista imediatamente.

### RF-005 — Experiência de Integração (Loading, Sucesso e Erro)
A interface deve consumir a API real, exibindo indicadores visuais de carregamento (*loading*) durante requisições, confirmações de sucesso e mensagens de erro claras em caso de validação, sessão expirada (`401`) ou falha de conexão com o servidor.

- **Critério de Aceite:**
  - **Dado** uma requisição em andamento ou falha de rede/API
  - **Quando** o usuário interagir com formulários ou ações da lista
  - **Então** os botões de envio/exclusão devem ficar desabilitados com estado de *loading* para evitar cliques duplicados, e qualquer erro retornado pela API ou de rede deve ser exibido de forma legível.

---

## 3. Requisitos Não Funcionais (RNF)

- **RNF-001 (Arquitetura em Camadas):** O backend deve ser organizado em camadas claras (`routes`, `controllers`, `services`, `repositories`, `middlewares`, `config`, `db`).
- **RNF-002 (Segurança Profissional):** Senhas com hash seguro (`scrypt`), autenticação JWT, CORS explicitamente configurado para `CORS_ORIGIN`, queries SQL 100% parametrizadas e segredos exclusivamente em `.env` (com `.env.example` versionado).
- **RNF-003 (Resiliência e Tratamento de Erros):** Todas as operações assíncronas e de banco devem possuir tratamento de exceções (`try/catch` / wrapper assíncrono + middleware global de erros), impedindo que promessas não tratadas derrubem o servidor.
- **RNF-004 (Prontidão para Publicação):** O projeto deve conter variáveis configuráveis (`PORT`, `DB_PATH`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`, `VITE_API_URL`) e documentação no `README.md` com instruções de execução local e deploy.

---

## 4. Requisitos Inversos (RI — O que o sistema NUNCA pode fazer)

- **RI-001 (Sem Senha em Texto Puro ou Vazamento de Hash):** O sistema nunca deve salvar senhas sem hash no banco nem retornar `password_hash` em nenhuma resposta JSON da API.
- **RI-002 (Sem Acesso Privado Sem Token):** Nenhuma rota de dados privados pode responder com sucesso (`200`/`201`/`204`) sem um JWT válido e não expirado.
- **RI-003 (Sem Escalada de Privilégio / IDOR):** Um usuário autenticado nunca pode ler, alterar ou excluir registros pertencentes a outro usuário manipulando o ID na URL ou enviando `user_id` no payload.
- **RI-004 (Sem Vazamento de Segredos no Git):** O arquivo `.env` real nunca pode ser versionado no repositório (`.gitignore` obrigatório); `JWT_SECRET` nunca pode ficar hardcoded em produção (aplicação falha ao iniciar em produção se `JWT_SECRET` estiver ausente).
- **RI-005 (Sem SQL Injection e Sem Dados Órfãos):** Nenhuma query pode concatenar input do usuário, e o banco deve aplicar `FOREIGN KEY` com `PRAGMA foreign_keys = ON` para impedir registros órfãos.

---

## 5. Auditoria Estática de QA (Fase 1 — Modelo V)
- **Completude CRUD:** Create, Read (lista + detalhe), Update e Delete cobertos em `RF-004`.
- **Ambiguidades resolvidas:** Tamanho mínimo de senha fixado em **8 caracteres**; normalização de e-mail para `lowercase + trim`; resposta anti-IDOR padronizada em `404 Not Found` para evitar enumeração de IDs de terceiros; `user_id` sempre derivado exclusivamente do token JWT.
- **Testabilidade:** Todos os RF, RNF e RI possuem critérios de aceite objetivos e verificáveis via testes automatizados (unitários, integração API+SQLite e componentes UI).
