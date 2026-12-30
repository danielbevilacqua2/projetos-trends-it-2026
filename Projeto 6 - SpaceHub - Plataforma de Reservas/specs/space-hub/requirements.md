# Especificação de Requisitos — SpaceHub (Plataforma de Reservas de Espaços)

## 1. Visão Geral e Objetivo de Negócio
Construir uma plataforma full-stack de reservas de espaços (imóveis, coworkings e ambientes profissionais) que conecte **Anfitriões** e **Hóspedes** sobre uma base de dados única e consistente. O sistema deve eliminar o controle manual, garantir integridade absoluta contra reservas duplicadas (*overbooking*) e proteger os dados e recursos de cada usuário.

### Escopo
- **Incluído:** Cadastro/login com diferenciação de papéis (`HOST` e `GUEST`), CRUD completo de espaços pelo anfitrião com upload de imagem, busca dinâmica por localização/características/datas disponíveis, motor de reserva com bloqueio transacional de conflitos, painel de reservas ativas/histórico e configuração pronta para publicação em nuvem.
- **Fora de Escopo (Não implementar nesta versão):** Gateway de pagamento real (cartão/Pix), chat em tempo real entre anfitrião e hóspede, sistema de avaliações/estrelas e login social (OAuth).

---

## 2. Requisitos Funcionais (RF)

### RF-001 — Sistema de Contas e Papéis (`HOST` e `GUEST`)
O sistema deve permitir cadastro, login e logout seguros com **Nome**, **E-mail** (único, normalizado), **Senha** (mínimo 8 caracteres, armazenada em hash) e **Papel** (`HOST` para Anfitrião ou `GUEST` para Hóspede). A autenticação deve utilizar JWT.

- **Critério de Aceite 1 (Cadastro e Papel):**
  - **Dado** que um usuário se cadastra selecionando o papel `HOST` ou `GUEST`
  - **Quando** concluir o login
  - **Então** o sistema deve emitir um JWT contendo o identificador e o papel do usuário, liberando apenas as funcionalidades permitidas para aquele perfil.
- **Critério de Aceite 2 (Acesso Negado):**
  - **Dado** um usuário não autenticado ou com papel inadequado (ex.: `GUEST` tentando criar um anúncio)
  - **Quando** acessar uma rota protegida
  - **Então** a API deve retornar `401 Unauthorized` (sem token) ou `403 Forbidden` (papel sem permissão).

### RF-002 — Gerenciamento de Anúncios / Espaços (Painel do Anfitrião)
O usuário com papel `HOST` deve poder **Criar, Listar, Editar e Excluir** exclusivamente os próprios espaços, informando: **Título**, **Descrição**, **Localização (Cidade/Bairro)**, **Preço por Noite** (valor positivo), **Características/Comodidades** (ex.: Wi-Fi, Estacionamento, Ar-condicionado, Sala de Reunião) e **pelo menos 1 foto** (upload real com validação de formato e tamanho).

- **Critério de Aceite:**
  - **Dado** um anfitrião autenticado
  - **Quando** cadastrar um espaço válido com imagem (`JPG`, `PNG` ou `WEBP`)
  - **Então** o espaço e a referência da imagem devem ser persistidos no banco SQL, passando a aparecer imediatamente no catálogo de busca.

### RF-003 — Busca Dinâmica e Disponibilidade Real por Datas
A tela principal deve permitir buscar espaços por **Localização**, filtrar por **Características** e informar um intervalo de datas (**Check-in** e **Check-out**). Quando as datas forem informadas, o sistema deve consultar o banco e retornar **apenas espaços livres** naquele período.

- **Critério de Aceite:**
  - **Dado** que o Espaço X já possui uma reserva confirmada de `10/05` a `12/05`
  - **Quando** um hóspede buscar espaços disponíveis para `11/05` a `13/05`
  - **Então** o Espaço X não deve aparecer como disponível para aquele intervalo.

### RF-004 — Motor de Disponibilidade e Reserva Atômica (Anti-Overbooking)
O usuário autenticado deve conseguir reservar um espaço selecionando `check_in` e `check_out` (com `check_out > check_in` e datas válidas). Antes de gravar, o backend deve verificar em **transação no banco** se existe qualquer reserva ativa sobreposta (`existing.check_in < new.check_out AND existing.check_out > new.check_in`).

- **Critério de Aceite 1 (Reserva Livre):**
  - **Dado** um espaço livre no período escolhido
  - **Quando** o hóspede confirmar a reserva
  - **Então** o sistema deve calcular o valor total (`noites × preço_por_noite`), persistir a reserva no banco com status `CONFIRMED` e retornar HTTP `201`.
- **Critério de Aceite 2 (Conflito / Concorrência):**
  - **Dado** que o período já está ocupado (ou duas requisições chegam simultaneamente para o mesmo espaço e datas)
  - **Quando** a segunda tentativa for processada
  - **Então** o servidor deve bloquear a operação com HTTP `409 Conflict` e mensagem clara de indisponibilidade.

### RF-005 — Painel do Hóspede (Reservas Ativas e Histórico)
O sistema deve oferecer uma área autenticada onde o usuário visualiza suas **Reservas Ativas** (futuras ou em curso) e seu **Histórico** (reservas passadas ou canceladas), com opção de cancelar uma reserva futura.

- **Critério de Aceite:**
  - **Dado** um hóspede com reservas cadastradas
  - **Quando** acessar "Minhas Reservas"
  - **Então** deve ver separação clara entre reservas ativas e histórico, exibindo nome do espaço, foto, datas, valor total e status.

---

## 3. Requisitos Não Funcionais (RNF)

- **RNF-001 (Arquitetura e Persistência Real):** Backend em camadas (`routes`, `controllers`, `services`, `repositories`, `middlewares`), banco relacional SQL com chaves estrangeiras (`PRAGMA foreign_keys = ON`) e dados principais exclusivamente no banco (zero `localStorage` para catálogo/reservas).
- **RNF-002 (Segurança Profissional):** Hash de senha (`scrypt`), autenticação JWT, CORS configurado via `.env`, queries 100% parametrizadas e segredos fora do repositório (`.env` no `.gitignore` + `.env.example`).
- **RNF-003 (Performance e Validação de Mídia):** Upload de imagens com validação estrita de MIME type (`image/jpeg`, `image/png`, `image/webp`) e limite máximo de tamanho (ex.: 2MB), com camada de storage desacoplada (disco local em dev / pronta para Cloudinary ou S3 em nuvem).
- **RNF-004 (Resiliência e Responsividade):** Middleware global de tratamento de erros (`try/catch` em todas as rotas), interface responsiva (desktop e mobile) com estados de *loading* e mensagens amigáveis.

---

## 4. Requisitos Inversos (RI — O que o sistema NUNCA pode fazer)

- **RI-001 (Zero Overbooking):** O sistema nunca pode permitir duas reservas ativas com interseção de datas para o mesmo espaço, mesmo sob requisições concorrentes.
- **RI-002 (Zero IDOR e Quebra de Papel):** Um usuário `GUEST` nunca pode criar/editar/excluir espaços; um `HOST` nunca pode editar ou excluir um espaço pertencente a outro `HOST` manipulando o ID na URL.
- **RI-003 (Zero Exposição de Dados Sensíveis):** O sistema nunca pode salvar senhas em texto puro, retornar `password_hash` em respostas JSON ou versionar arquivos `.env` com segredos.
- **RI-004 (Zero Dados Hardcoded ou em `localStorage`):** Catálogo de espaços e reservas nunca podem ser simulados no frontend ou persistidos apenas em `localStorage`.
- **RI-005 (Zero SQL Injection e Upload Inseguro):** Nenhuma query pode concatenar input do usuário, e o endpoint de upload nunca pode aceitar arquivos executáveis/não-imagem ou payloads acima do limite definido.
