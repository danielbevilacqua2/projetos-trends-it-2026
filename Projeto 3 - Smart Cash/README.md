# Smart Cash — Dashboard Financeiro Inteligente

Aplicação web full-stack para controle e visualização financeira pessoal desenvolvida na **Residência TrendiIT 2026** seguindo **Spec-Driven Development (SDD / OpenSpec)** e execução progressiva em 5 camadas.

O **Smart Cash** transforma lançamentos individuais em leitura rápida, visual e confiável para responder:
1. **Quanto entrou?** (Total de receitas no período)
2. **Quanto saiu?** (Total de despesas no período)
3. **Em que categoria se gasta mais?** (Distribuição percentual e maior foco de despesa)
4. **O saldo está melhorando ou piorando?** (Tendência comparativa vs. período anterior)
5. **Qual é o principal ponto de atenção?** (Diagnóstico determinístico de saúde financeira)

---

## Principais Funcionalidades

- **Catálogo Normalizado de Categorias (3FN):** 11 categorias pré-definidas via migration Flyway (`4` de `ENTRADA` e `7` de `SAIDA`), com validação obrigatória de compatibilidade `tipo × categoria` em criação e edição.
- **CRUD Completo de Movimentações:** cadastro, listagem paginada server-side, edição com rascunho preservado via React 19.2 `<Activity>` e exclusão com confirmação modal (`ConfirmDialog` do PrimeReact).
- **Filtros Combinados:** seletor rápido por **Mês/Ano**, intervalo customizado (`dataInicio` / `dataFim` com validação `dataInicio <= dataFim`), `tipo` e `categoriaId`.
- **Motor de Indicadores com Precisão Monetária (`BigDecimal`):**
  - Resumo consolidado (entradas, saídas, saldo líquido e contagem de lançamentos).
  - Agrupamento de despesas por categoria com desempate alfabético determinístico.
  - **Tendência de saldo vs. período anterior** usando valor absoluto `|saldoAnterior|` no denominador para déficits negativos, sem divisão por zero (`MELHORA`, `PIORA`, `ESTAVEL`, `SEM_BASE`).
  - **Ponto de atenção determinístico** (`CRITICO` para saldo negativo, `ATENCAO` para saldo zerado com movimentação ou categoria única `>= 50%`, `INFO` para maior foco `< 50%`, `NEUTRO` sem despesas).
  - **Evolução mensal dos últimos 6 meses** com *zero-fill* (`0.00` em meses sem lançamentos).
- **Dashboard Dinâmico Sincronizado:** cards KPI em BRL (`Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`), gráfico de Rosca (despesas por categoria), gráfico de Barras (Entradas vs. Saídas 6 meses) e `DataTable` sincronizados via `Promise.all` + `AbortController`.

---

## Stack Técnica

| Camada | Tecnologias |
| :--- | :--- |
| **Back-end** | Java 25 LTS (Eclipse Temurin), Spring Boot 3.5.6, Spring Web, Spring Data JPA, Hibernate Validation, Spring Actuator, Flyway, Java `record` DTOs (sem Lombok), `BigDecimal` (`RoundingMode.HALF_UP`) |
| **Banco de Dados** | H2 em arquivo modo PostgreSQL (perfil `dev` / testes) e PostgreSQL 16 Alpine (perfil `prod` / Docker) |
| **Front-end** | React 19.2, Vite 6, PrimeReact 10.9, PrimeIcons, Chart.js 4, Axios (instância isolada com `AbortController`), CSS Mobile-First |
| **Infraestrutura** | Docker multi-stage não-root (`maven:3.9-eclipse-temurin-25-alpine` → `eclipse-temurin:25-jre-alpine`, `node:22-alpine` → `nginxinc/nginx-unprivileged:1.27-alpine`), Nginx com proxy reverso `/api/` e `docker-compose.yml` com `healthcheck` |

---

## Arquitetura e Estrutura de Pastas

```text
Projeto 3 - Smart Cash/
├── AGENTS.md                                  # Invariantes técnicos do projeto
├── docker-compose.yml                         # Orquestração PostgreSQL + Backend + Frontend
├── .env.example                               # Modelo de variáveis de ambiente (sem segredos)
├── openspec/
│   └── archive/
│       └── 2026-12-30-smart-cash/             # Specs arquivadas (requirements, design, tasks)
├── backend/
│   ├── Dockerfile                             # Multi-stage Maven + Temurin 25 JRE não-root
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/trendsit/smartcash/
│       │   ├── config/                        # CorsConfig
│       │   ├── controller/                    # CategoriaController, MovimentacaoController, DashboardController
│       │   ├── domain/                        # Categoria, Movimentacao, TipoMovimentacao
│       │   ├── dto/                           # Records de entrada/saída e enums de resposta
│       │   ├── exception/                     # Exceções de domínio + GlobalExceptionHandler (ProblemDetail)
│       │   ├── repository/                    # Repositories JPA + DespesaPorCategoriaProjection
│       │   └── service/                       # CategoriaService, MovimentacaoService, DashboardResumoService,
│       │                                      # TendenciaSaldoCalculator, PontoAtencaoEvaluator
│       └── main/resources/
│           ├── application.yml                # Configuração base (default profile: dev)
│           ├── application-dev.yml            # H2 em arquivo modo PostgreSQL
│           ├── application-prod.yml           # PostgreSQL via variáveis de ambiente
│           └── db/migration/                  # V1__create_schema.sql (DDL) + V2__seed_categorias.sql (DML)
└── frontend/
    ├── Dockerfile                             # Multi-stage Node 22 + Nginx unprivileged
    ├── nginx.conf                             # SPA fallback + proxy reverso /api/ + cache/security headers
    ├── vite.config.js                         # Otimização manualChunks
    ├── .env.example                           # VITE_API_BASE_URL
    └── src/
        ├── components/                        # HeaderBar, PeriodFilterBar, TransactionForm, AttentionBanner,
        │                                      # SummaryCards, ChartsSection, TransactionsTable
        ├── hooks/                             # useSmartCashDashboard (Promise.all + AbortController)
        ├── services/                          # apiClient.js, categoriasService, movimentacoesService, dashboardService
        ├── styles/                            # dashboard.css (Mobile-First)
        └── utils/                             # formatters.js (BRL/datas), dateRanges.js
```

---

## Contrato da API REST (`/api/v1`)

| Método | Endpoint | Descrição | Status Sucesso | Status Erro |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/categorias` | Lista categorias seed (filtro opcional `?tipo=ENTRADA\|SAIDA`) | `200 OK` | `400` |
| `GET` | `/api/v1/movimentacoes` | Lista paginada (`dataInicio`, `dataFim`, `tipo`, `categoriaId`, `page`, `size`, `sort`) | `200 OK` | `400` |
| `GET` | `/api/v1/movimentacoes/{id}` | Busca movimentação por ID | `200 OK` | `404` |
| `POST` | `/api/v1/movimentacoes` | Cadastra nova movimentação | `201 Created` (`Location`) | `400`, `404`, `422` |
| `PUT` | `/api/v1/movimentacoes/{id}` | Atualiza movimentação existente | `200 OK` | `400`, `404`, `422` |
| `DELETE` | `/api/v1/movimentacoes/{id}` | Exclui movimentação | `204 No Content` | `404` |
| `GET` | `/api/v1/dashboard/resumo` | Indicadores consolidados, tendência, ponto de atenção e evolução 6 meses | `200 OK` | `400` |

### Padrão de Erros — `ProblemDetail` (RFC 7807)
Todas as falhas retornam `application/problem+json` via `GlobalExceptionHandler`:
- **`400 Bad Request`:** validação de campos (`errors` por campo), JSON/enum/data inválidos ou `dataInicio > dataFim`.
- **`404 Not Found`:** movimentação ou categoria inexistente.
- **`409 Conflict`:** violação de integridade de banco de dados.
- **`422 Unprocessable Entity`:** violação de regra de negócio (ex.: incompatibilidade `tipo × categoria` em `POST` ou `PUT`).
- **`500 Internal Server Error`:** mensagem genérica segura, sem expor *stack trace*.

---

## Como Executar

### Opção 1 — Via Docker Compose (PostgreSQL 16 + Back-end + Front-end Nginx)

Pré-requisito: Docker Desktop instalado e em execução.

```powershell
# 1. Na raiz de "Projeto 3 - Smart Cash", crie o arquivo .env a partir do exemplo
Copy-Item .env.example .env

# 2. Edite .env e defina uma senha forte em POSTGRES_PASSWORD

# 3. Suba todos os serviços com build multi-stage e healthchecks
docker compose up --build
```

- **Front-end (Dashboard):** `http://localhost:3000`
- **Back-end (API / Health):** `http://localhost:8080/actuator/health`

Para encerrar:
```powershell
docker compose down
```

### Opção 2 — Modo Desenvolvimento Local (H2 em arquivo + Vite Dev Server)

Pré-requisitos: Java 25 LTS, Maven 3.9+, Node.js 22+ e npm.

**1. Back-end (perfil `dev` padrão com H2 em `./data/smartcash`):**
```powershell
mvn -f backend/pom.xml spring-boot:run
```
- API disponível em `http://localhost:8080/api/v1`
- Console H2 em `http://localhost:8080/h2-console`

**2. Front-end (em outro terminal):**
```powershell
Copy-Item frontend/.env.example frontend/.env
npm --prefix frontend install
npm --prefix frontend run dev
```
- Aplicação disponível em `http://localhost:5173`

---

## Testes e Qualidade

### Back-end (`mvn clean test`)
```powershell
mvn -f backend/pom.xml clean test
```
Pirâmide validada com **59 testes automatizados (`0` falhas, `0` erros, `0` ignorados)**:
- **29 testes unitários puros** (JUnit 5 + Mockito + Bean Validation): `MovimentacaoRequestValidationTest`, `CategoriaServiceTest`, `MovimentacaoServiceTest`, `TendenciaSaldoCalculatorTest`, `PontoAtencaoEvaluatorTest`, `DashboardResumoServiceTest`.
- **20 testes de fatia web (`@WebMvcTest` / `MockMvc`):** `GlobalExceptionHandlerTest`, `CategoriaControllerTest`, `MovimentacaoControllerTest`, `DashboardControllerTest`.
- **5 testes de persistência (`@DataJpaTest` + H2/Flyway):** `MovimentacaoRepositoryTest`.
- **5 testes de integração ponta a ponta (`@SpringBootTest`):** `SmartCashApplicationTests`, `SmartCashIntegrationTest`.

### Front-end (`lint` e `build`)
```powershell
npm --prefix frontend run lint
npm --prefix frontend run build
```

### Validação Docker Compose
```powershell
docker compose --env-file .env.example config
```
