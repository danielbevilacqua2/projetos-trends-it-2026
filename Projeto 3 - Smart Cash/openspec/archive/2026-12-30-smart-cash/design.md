# Arquitetura e Design Técnico — Smart Cash (Dashboard Financeiro Inteligente)

**Projeto:** Smart Cash — Residência TrendiIT 2026  
**Módulo / Change:** `smart-cash`  
**Base de Requisitos:** [requirements.md](./requirements.md)  
**Status:** Aguardando aprovação humana (Parada Obrigatória #3)

---

## 1. Arquitetura Macro (Camadas + C4 Resumido)

O **Smart Cash** segue uma arquitetura **Full-Stack desacoplada** com API REST em **Java / Spring Boot** (arquitetura em camadas limpas: Controller → Service → Repository → Banco Relacional) e SPA em **React 19.2 + Vite + PrimeReact + Chart.js + Axios**, com empacotamento containerizado via **Docker / Docker Compose**.

### 1.1 C4 — Nível 1 (Contexto) e Nível 2 (Contêineres)

```mermaid
flowchart LR
    User["Usuário Financeiro<br/>(Navegador Web / Mobile)"]
    subgraph SmartCash["Smart Cash System"]
        FE["Front-end SPA<br/>React 19.2 + Vite + PrimeReact + Chart.js<br/>(Nginx em prod / Vite Dev Server em dev)"]
        BE["Back-end API REST<br/>Java 25 + Spring Boot 3.5<br/>Spring Web + JPA + Flyway"]
        DB[("Banco Relacional SQL<br/>H2 em arquivo (dev)<br/>PostgreSQL 16 (prod)")]
    end

    User -->|"HTTPS / UI Interativa"| FE
    FE -->|"REST JSON (Axios /api/v1)"| BE
    BE -->|"JDBC / JPA + Flyway"| DB
```

### 1.2 C4 — Nível 3 (Componentes do Back-end)

```mermaid
flowchart TD
    subgraph Web["Camada Web (REST)"]
        CC["CategoriaController"]
        MC["MovimentacaoController"]
        DC["DashboardController"]
        GEH["GlobalExceptionHandler<br/>(@RestControllerAdvice / ProblemDetail)"]
    end

    subgraph Service["Camada de Serviço (SRP)"]
        CS["CategoriaService"]
        MS["MovimentacaoService"]
        DS["DashboardResumoService"]
        TC["TendenciaSaldoCalculator"]
        PAC["PontoAtencaoEvaluator"]
    end

    subgraph Data["Camada de Persistência"]
        CR["CategoriaRepository"]
        MR["MovimentacaoRepository"]
        FW["Flyway Migrations<br/>(V1 DDL + V2 Seed)"]
    end

    CC --> CS
    MC --> MS
    DC --> DS
    CS --> CR
    MS --> MR
    MS --> CR
    DS --> MR
    DS --> TC
    DS --> PAC
    GEH -.->|"Intercepta erros"| Web
```

---

## 2. Decisões de Padrões (SRP e GoF — O que usar e o que NÃO usar)

### 2.1 Princípio da Responsabilidade Única (SRP) e Injeção de Dependências
- **Injeção exclusivamente por construtor** gerenciada pelo container IoC do Spring (campos `private final`). **Nenhum Singleton estático manual** (`getInstance()`).
- **Separação por ator/razão de mudança:**
  - `CategoriaService`: consulta ao catálogo normalizado de categorias.
  - `MovimentacaoService`: regras de CRUD, validação de integridade `tipo × categoria` e validação de intervalo `dataInicio <= dataFim`.
  - `DashboardResumoService`: orquestração das consultas de agregação do período atual, período anterior e série de 6 meses.
  - `TendenciaSaldoCalculator` e `PontoAtencaoEvaluator`: componentes puros (stateless, sem acesso a banco) dedicados às regras matemáticas de tendência (`BigDecimal` + `|saldoAnterior|`) e classificação determinística de ponto de atenção — fáceis de testar unitariamente em 100% dos ramos.

### 2.2 Uso Consciente de Padrões GoF (Anti-Overengineering)
- **Padrões adotados (nativos ou simples):**
  - **DTO / Data Mapper:** Java `record` imutáveis para entrada/saída da API, evitando exposição de entidades JPA (`RI-08`).
  - **Repository (Spring Data JPA):** abstração de acesso a dados com consultas parametrizadas.
  - **Facade (leve):** `DashboardResumoService` consolida os dados do dashboard em um único endpoint coeso (`GET /api/v1/dashboard/resumo`) para reduzir round-trips.
- **Padrões explicitamente NÃO adotados no MVP:**
  - **Abstract Factory / Builder complexo / Factory Method artificial:** desnecessários para 2 entidades e DTOs simples com `record`.
  - **Strategy / Chain of Responsibility:** não há múltiplos algoritmos plugáveis de exportação ou motores dinâmicos de regras no MVP; `TendenciaSaldoCalculator` e `PontoAtencaoEvaluator` diretos e legíveis são superiores em clareza e manutenção.
  - **Singleton manual:** substituído integralmente pelo escopo singleton nativo dos beans Spring.

---

## 3. Modelagem de Banco de Dados (4 Etapas em Sequência)

### Etapa 1 — Modelo Conceitual

**Mini-mundo:** O sistema registra movimentações financeiras pessoais (`Movimentacao`). Cada movimentação possui descrição, valor monetário positivo, tipo (`ENTRADA` ou `SAIDA`), data da movimentação e pertence obrigatoriamente a uma única `Categoria` pré-definida. Cada `Categoria` possui nome único dentro do seu tipo (`ENTRADA` ou `SAIDA`) e pode classificar zero, uma ou muitas movimentações.

- **Entidades (no singular):** `Categoria`, `Movimentacao`.
- **Cardinalidades `(min, max)`:**
  - `Categoria` `(0, N)` — classifica — `(1, 1)` `Movimentacao`.

```mermaid
erDiagram
    CATEGORIA ||--o{ MOVIMENTACAO : "classifica (1,1) para (0,N)"
    CATEGORIA {
        BIGINT id PK
        VARCHAR nome
        VARCHAR tipo
    }
    MOVIMENTACAO {
        BIGINT id PK
        VARCHAR descricao
        DECIMAL valor
        VARCHAR tipo
        DATE data_movimentacao
        BIGINT categoria_id FK
        TIMESTAMP criado_em
        TIMESTAMP atualizado_em
    }
```

### Etapa 2 — Modelo Lógico Formal

- `categoria(id, nome, tipo)`
  - **PK (irredutível):** `id`
  - **Unique Key:** `(nome, tipo)`
  - **Check:** `tipo IN ('ENTRADA', 'SAIDA')`
- `movimentacao(id, descricao, valor, tipo, data_movimentacao, categoria_id, criado_em, atualizado_em)`
  - **PK (irredutível):** `id`
  - **FK qualificada:** `categoria_id` → `categoria(id)` (tipos idênticos: `BIGINT`)
  - **Checks:** `valor > 0`, `tipo IN ('ENTRADA', 'SAIDA')`

### Etapa 3 — Auditoria de Normalização (`1FN -> 2FN -> 3FN`)

- **1FN (Atomicidade):** Todos os atributos são atômicos (sem listas, arrays ou grupos repetitivos). Cada linha possui chave primária única.
- **2FN (Dependência Funcional Total):** As PKs de `categoria(id)` e `movimentacao(id)` são simples (não compostas), eliminando qualquer dependência parcial.
- **3FN (Sem Dependências Transitivas):**
  - Em `categoria`: `id -> nome, tipo`. Nenhuma coluna não-chave determina outra coluna não-chave.
  - Em `movimentacao`: `id -> descricao, valor, tipo, data_movimentacao, categoria_id, criado_em, atualizado_em`. O nome da categoria **não** é replicado em `movimentacao` (evita texto livre duplicado e anomalias de atualização).
  - *Nota sobre `movimentacao.tipo`:* Mantido explicitamente na movimentação por requisito de domínio/consulta rápida e validado em regra de negócio (`RN-03`) contra `categoria.tipo` na camada de serviço (tanto em `POST` quanto em `PUT`), garantindo consistência sem desnormalizar o nome da categoria.

### Etapa 4 — Modelo Físico (Migrations Flyway DDL + DML Separadas)

As migrations ficarão em `backend/src/main/resources/db/migration/` usando SQL ANSI portável compatível com **PostgreSQL 16** e **H2 em modo PostgreSQL** (`MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE`):

#### `V1__create_schema.sql` (Somente DDL)
```sql
CREATE TABLE categoria (
    id BIGINT GENERATED BY DEFAULT AS IDENTITY,
    nome VARCHAR(60) NOT NULL,
    tipo VARCHAR(10) NOT NULL,
    CONSTRAINT pk_categoria PRIMARY KEY (id),
    CONSTRAINT uk_categoria_nome_tipo UNIQUE (nome, tipo),
    CONSTRAINT ck_categoria_tipo CHECK (tipo IN ('ENTRADA', 'SAIDA'))
);

CREATE TABLE movimentacao (
    id BIGINT GENERATED BY DEFAULT AS IDENTITY,
    descricao VARCHAR(120) NOT NULL,
    valor DECIMAL(12, 2) NOT NULL,
    tipo VARCHAR(10) NOT NULL,
    data_movimentacao DATE NOT NULL,
    categoria_id BIGINT NOT NULL,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_movimentacao PRIMARY KEY (id),
    CONSTRAINT fk_movimentacao_categoria FOREIGN KEY (categoria_id) REFERENCES categoria (id),
    CONSTRAINT ck_movimentacao_valor_positivo CHECK (valor > 0),
    CONSTRAINT ck_movimentacao_tipo CHECK (tipo IN ('ENTRADA', 'SAIDA'))
);

CREATE INDEX idx_movimentacao_data ON movimentacao (data_movimentacao);
CREATE INDEX idx_movimentacao_tipo_data ON movimentacao (tipo, data_movimentacao);
CREATE INDEX idx_movimentacao_categoria ON movimentacao (categoria_id);
```

#### `V2__seed_categorias.sql` (Somente DML — 11 Categorias)
```sql
INSERT INTO categoria (nome, tipo) VALUES
    ('Salário', 'ENTRADA'),
    ('Freelance', 'ENTRADA'),
    ('Rendimentos', 'ENTRADA'),
    ('Outros (Entrada)', 'ENTRADA'),
    ('Alimentação', 'SAIDA'),
    ('Moradia', 'SAIDA'),
    ('Transporte', 'SAIDA'),
    ('Saúde', 'SAIDA'),
    ('Lazer', 'SAIDA'),
    ('Educação', 'SAIDA'),
    ('Outros (Saída)', 'SAIDA');
```

- **Limites Transacionais:** Escritas (`POST`, `PUT`, `DELETE`) anotadas com `@Transactional`; leituras anotadas com `@Transactional(readOnly = true)`.
- **Proteção contra N+1:** Consultas de listagem de movimentações usarão `@EntityGraph(attributePaths = "categoria")` (ou `JOIN FETCH`), evitando consultas extras por linha.

---

## 4. Contrato REST Completo

Base URL: `/api/v1` — Content-Type: `application/json`. Nenhuma URL contém verbos de ação.

### 4.1 Endpoints

| Método | Rota | Query Params | Status Sucesso | Status Erro | RF |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/categorias` | `tipo` (opcional: `ENTRADA` \| `SAIDA`) | `200 OK` | `400` | `RF-01` |
| `GET` | `/api/v1/movimentacoes` | `dataInicio` (`YYYY-MM-DD`), `dataFim` (`YYYY-MM-DD`), `tipo`, `categoriaId`, `page` (default `0`), `size` (default `20`, max `100`), `sort` (default `dataMovimentacao,desc`) | `200 OK` | `400` | `RF-03` |
| `GET` | `/api/v1/movimentacoes/{id}` | — | `200 OK` | `404` | `RF-03`, `RF-04` |
| `POST` | `/api/v1/movimentacoes` | — | `201 Created` (`Location` header) | `400`, `404`, `422` | `RF-02` |
| `PUT` | `/api/v1/movimentacoes/{id}` | — | `200 OK` | `400`, `404`, `422` | `RF-04` |
| `DELETE` | `/api/v1/movimentacoes/{id}` | — | `204 No Content` | `404` | `RF-05` |
| `GET` | `/api/v1/dashboard/resumo` | `dataInicio` (`YYYY-MM-DD`, opcional), `dataFim` (`YYYY-MM-DD`, opcional) — default: mês corrente | `200 OK` | `400` | `RF-06`..`RF-09` |

*(Observação: `409 Conflict` fica mapeado no `GlobalExceptionHandler` para violações de integridade de banco `DataIntegrityViolationException`, e `422 Unprocessable Entity` para violação de regra de domínio como divergência `tipo × categoria` em `POST`/`PUT`.)*

### 4.2 DTOs (Java `record`) e Bean Validation

#### `CategoriaResponse`
```json
{
  "id": 5,
  "nome": "Alimentação",
  "tipo": "SAIDA"
}
```

#### `MovimentacaoRequest` (Entrada para `POST` e `PUT`)
- `descricao`: `@NotBlank`, `@Size(max = 120)`
- `valor`: `@NotNull`, `@DecimalMin(value = "0.01")`, `@Digits(integer = 10, fraction = 2)`
- `tipo`: `@NotNull` (`TipoMovimentacao`: `ENTRADA` | `SAIDA`)
- `categoriaId`: `@NotNull`, `@Positive`
- `data`: `@NotNull` (`LocalDate`, formato ISO `YYYY-MM-DD`)

```json
{
  "descricao": "Supermercado Semanal",
  "valor": 250.75,
  "tipo": "SAIDA",
  "categoriaId": 5,
  "data": "2026-12-15"
}
```

#### `MovimentacaoResponse`
```json
{
  "id": 10,
  "descricao": "Supermercado Semanal",
  "valor": 250.75,
  "tipo": "SAIDA",
  "data": "2026-12-15",
  "categoria": {
    "id": 5,
    "nome": "Alimentação",
    "tipo": "SAIDA"
  }
}
```

#### `DashboardResumoResponse` (`GET /api/v1/dashboard/resumo`)
```json
{
  "periodo": {
    "dataInicio": "2026-12-01",
    "dataFim": "2026-12-31"
  },
  "totalReceitas": 5850.50,
  "totalDespesas": 2000.00,
  "saldoAtual": 3850.50,
  "totalMovimentacoes": 8,
  "despesasPorCategoria": [
    {
      "categoriaId": 6,
      "categoriaNome": "Moradia",
      "total": 900.00,
      "percentual": 45.00
    }
  ],
  "maiorCategoriaDespesa": {
    "categoriaId": 6,
    "categoriaNome": "Moradia",
    "total": 900.00,
    "percentual": 45.00
  },
  "tendenciaSaldo": {
    "status": "MELHORA",
    "saldoPeriodoAnterior": 3000.00,
    "variacaoAbsoluta": 850.50,
    "variacaoPercentual": 28.35,
    "mensagem": "Saldo aumentou em relação ao período anterior"
  },
  "pontoAtencao": {
    "nivel": "INFO",
    "titulo": "Maior foco de despesa",
    "mensagem": "Moradia concentra 45,0% das despesas do período"
  },
  "evolucaoMensal": [
    { "mes": "2026-07", "label": "Jul/26", "totalReceitas": 0.00, "totalDespesas": 0.00 },
    { "mes": "2026-08", "label": "Ago/26", "totalReceitas": 0.00, "totalDespesas": 0.00 },
    { "mes": "2026-09", "label": "Set/26", "totalReceitas": 0.00, "totalDespesas": 0.00 },
    { "mes": "2026-10", "label": "Out/26", "totalReceitas": 0.00, "totalDespesas": 0.00 },
    { "mes": "2026-11", "label": "Nov/26", "totalReceitas": 4500.00, "totalDespesas": 1500.00 },
    { "mes": "2026-12", "label": "Dez/26", "totalReceitas": 5850.50, "totalDespesas": 2000.00 }
  ]
}
```

### 4.3 Tratamento Global de Erros (`@RestControllerAdvice` + `ProblemDetail` RFC 7807)

Todas as falhas retornam `application/problem+json`:
- `MethodArgumentNotValidException` / `ConstraintViolationException` / `MethodArgumentTypeMismatchException` / `PeriodoInvalidoException` (`dataInicio > dataFim`) → `400 Bad Request` com propriedade `errors` (mapa `campo -> mensagem`).
- `RecursoNaoEncontradoException` (movimentação ou categoria inexistente) → `404 Not Found`.
- `RegraNegocioException` (ex.: `tipo × categoria` incompatível em `POST`/`PUT`) → `422 Unprocessable Entity`.
- `DataIntegrityViolationException` → `409 Conflict`.
- Exceção genérica não tratada → `500 Internal Server Error` (sem vazar stack trace).

---

## 5. Arquitetura Front-end (React 19.2 + Vite + PrimeReact + Chart.js + Axios)

### 5.1 Biblioteca Única de UI
- **PrimeReact** (`DataTable`, `Column`, `Card`, `Button`, `InputText`, `InputNumber`, `Dropdown`, `Calendar`, `Tag`, `Message`, `Toast`, `ConfirmDialog`, `Dialog`, `ProgressSpinner`, `Chart` com `chart.js`) + `primeicons`.
- **Nenhuma outra biblioteca de UI** (proibido misturar MUI, Bootstrap ou Ant Design). Layout responsivo construído com **CSS Grid / Flexbox Mobile-First** em CSS modular próprio.

### 5.2 Estrutura de Diretórios e Árvore de Componentes (`PascalCase`)

```text
frontend/
├── src/
│   ├── main.jsx                       # <StrictMode> + PrimeReactProvider + temas PrimeReact
│   ├── App.jsx                        # Layout principal + <Toast> + <ConfirmDialog>
│   ├── styles/
│   │   └── dashboard.css              # Mobile-First (360px -> 768px -> 1200px)
│   ├── services/
│   │   ├── http/
│   │   │   └── apiClient.js           # axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL })
│   │   ├── categoriaService.js        # GET /categorias (com signal)
│   │   ├── movimentacaoService.js     # CRUD /movimentacoes (com signal)
│   │   └── dashboardService.js        # GET /dashboard/resumo (com signal)
│   ├── utils/
│   │   ├── formatters.js              # Intl.NumberFormat('pt-BR', BRL), percentual e datas
│   │   └── dateRanges.js              # Cálculo de mês/ano -> [dataInicio, dataFim]
│   ├── hooks/
│   │   └── useSmartCashDashboard.js   # Fonte única de verdade (Promise.all + AbortController)
│   └── components/
│       ├── HeaderBar.jsx              # Cabeçalho + botão recolher/expandir formulário
│       ├── PeriodFilterBar.jsx        # Seletor rápido Mês/Ano + intervalo customizado + tipo + categoria
│       ├── SummaryCards.jsx           # Cards: Receitas, Despesas, Saldo + Tendência, Ponto de Atenção
│       ├── AttentionBanner.jsx        # Destaque visual do ponto de atenção (CRITICO/ATENCAO/INFO/NEUTRO)
│       ├── TransactionForm.jsx        # Controlled form (criação e edição; filtra categorias por tipo)
│       ├── ChartsSection.jsx          # Rosca (Despesas por Categoria) + Barras (Entradas vs. Saídas 6m)
│       └── TransactionsTable.jsx      # PrimeReact DataTable filtrável/ordenável + ações Editar/Excluir
```

### 5.3 Fluxo de Dados, `<Activity>` e Sincronização Integral
- **Fonte única de verdade (`useSmartCashDashboard`):**
  - Mantém `filters` (default: mês/ano atual), `movimentacoes`, `resumo`, `categorias`, `loading`, `error` e `editingItem`.
  - Sempre que `filters` muda ou após `POST`/`PUT`/`DELETE`, executa `Promise.all([listarMovimentacoes(params, signal), obterResumo(periodoParams, signal)])` com um novo `AbortController` (abortando requisições anteriores em voo).
  - `setLoading(true)` antes da chamada e `setLoading(false)` garantido em `finally`.
  - Atualizações de estado com forma funcional (`prev => ...`), listas com `key={item.id}`, checagem segura de `error.response?.data?.detail` (diferenciando erro de rede, erro HTTP e cancelamento `ERR_CANCELED`).
- **Uso justificado de `<Activity>` (React 19.2):**
  - O painel do `TransactionForm` pode ser recolhido/expandido pelo usuário no topo do dashboard usando `<Activity mode={showForm ? 'visible' : 'hidden'}>`, preservando os campos preenchidos pelo usuário caso ele oculte o formulário para consultar a tabela/gráficos e volte em seguida.
- **Formulários Controlados e Acessibilidade:**
  - Todos os inputs são *controlled components* com `name` alinhado ao DTO (`descricao`, `valor`, `tipo`, `categoriaId`, `data`), `<label htmlFor>`, `onSubmit` com `e.preventDefault()`, validação inline antes do envio e troca automática da lista de categorias ao alternar `ENTRADA`/`SAIDA` (limpando `categoriaId` incompatível).
  - Exclusão dispara `confirmDialog` do PrimeReact (zero `alert()`/`confirm()`).

---

## 6. Arquitetura Docker e Perfis de Execução

### 6.1 Perfis Spring Boot
- `application.yml`: configurações comuns (Flyway habilitado, `open-in-view: false`, Jackson com `LocalDate` ISO, `server.port: ${SERVER_PORT:8080}`, CORS via `${CORS_ALLOWED_ORIGINS:http://localhost:5173}`).
- `application-dev.yml` (padrão local): H2 em arquivo (`jdbc:h2:file:./data/smartcash;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH`), console H2 opcional em dev, Flyway rodando `V1` e `V2`.
- `application-prod.yml` (containers): PostgreSQL 16 via `${DB_URL}`, `${DB_USER}`, `${DB_PASSWORD}`, `ddl-auto: validate`, Flyway ativo.

### 6.2 Containers (`Dockerfile` Multi-stage Não-Root + `docker-compose.yml`)
- `backend/Dockerfile`:
  - Stage 1 (`maven:3.9-eclipse-temurin-25` ou compatível): compila o JAR (`mvn -B package -DskipTests`).
  - Stage 2 (`eclipse-temurin:25-jre-alpine`): cria usuário não-root (`appuser`), copia o `.jar`, expõe `8080`, `HEALTHCHECK` em `/actuator/health` (ou endpoint leve `/api/v1/categorias`).
- `frontend/Dockerfile`:
  - Stage 1 (`node:22-alpine` / `node:26-alpine`): `npm ci` + `npm run build`.
  - Stage 2 (`nginxinc/nginx-unprivileged:alpine`): serve `dist/` como usuário não-root na porta `8080` e faz proxy reverso de `/api/` para `http://backend:8080/api/`.
- `.dockerignore` em `backend/` e `frontend/` (ignorando `target/`, `node_modules/`, `dist/`, `.git/`, `data/`, `.env`).
- `.env.example` na raiz de `Projeto 3 - Smart Cash/` (sem segredos reais).
- `docker-compose.yml`: serviços `db` (`postgres:16-alpine` com `pg_isready` healthcheck), `backend` (`depends_on: db: service_healthy` + healthcheck) e `frontend` (`depends_on: backend: service_healthy`, exposto em `http://localhost:3000`).

---

## 7. Verificação de Compatibilidade de Stack (Ambiente Real)

Ambiente verificado localmente na Fase 3:
- **Java:** Eclipse Temurin `25.0.5.1 LTS` (bytecode major version `69`)
- **Maven:** Apache Maven `3.10.2`
- **Node.js:** `v26.15.1` | **npm:** `11.21.3`
- **Git:** `2.56.1.windows.1` | **Docker:** pendente de instalação

### 7.1 Back-end com Java 25 LTS
| Componente | Decisão / Versão Alvo | Risco e Mitigação |
| :--- | :--- | :--- |
| **Spring Boot** | `3.5.6` (ou última `3.5.x` estável) | Suporte oficial a Java 25 mantendo estabilidade com JPA, Flyway e `ProblemDetail`. |
| **Lombok** | **Não utilizar (removido)** | Elimina o principal ponto de falha de annotation processing no JDK 25. Usaremos Java `record` nos DTOs e construtores/getters explícitos nas 2 entidades. |
| **Mockito / ByteBuddy** | Mockito `>= 5.18.0` / ByteBuddy `>= 1.17.x` | Versões antigas falham com `Unsupported class file major version 69`. Fixaremos `<mockito.version>` e `<byte-buddy.version>` no `pom.xml` se necessário. |
| **Maven Surefire / Compiler** | Surefire `>= 3.5.4`, `<maven.compiler.release>25</maven.compiler.release>` | Adicionar `<argLine>-XX:+EnableDynamicAgentLoading</argLine>` no Surefire para evitar warnings/bloqueios do agent inline do Mockito no JDK 25. |
| **Plano B (Fallback)** | JDK 21 LTS via `scoop install temurin21-jdk` | Se qualquer dependência transitiva quebrar no JDK 25 durante a Camada 1, basta alternar `<java.version>` para `21` sem alterar código. |

### 7.2 Front-end com Node.js `v26.15.1` e React 19.2
| Componente | Decisão / Versão Alvo | Risco e Mitigação |
| :--- | :--- | :--- |
| **Vite** | `^6.2.0` (ou `^7.x`) + `@vitejs/plugin-react` | Compatível com Node moderno (`v26.15.1`). |
| **React / ReactDOM** | `^19.2.0` | Suporta `<Activity>` nativamente e `<StrictMode>`. |
| **PrimeReact + PrimeIcons + Chart.js** | `primereact@^10.9.x` (latest), `primeicons@^7.0.0`, `chart.js@^4.4.x` | Caso o `npm install` acuse `ERESOLVE` por *peer dependency* declarada em `^18` por algum subpacote do PrimeReact, aplicar bloco `"overrides": { "react": "$react", "react-dom": "$react-dom" }` no `package.json` (preferível) ou instalar com `--legacy-peer-deps`. |
| **Axios** | `^1.8.x` | Compatível com `AbortController` nativo (`signal`); proibido usar `CancelToken` ou `axios.all`. |

---

## 8. Estratégia de Testabilidade (Pirâmide de Testes)

1. **Testes Unitários (JUnit 5 + Mockito — Caixa Branca):**
   - `TendenciaSaldoCalculatorTest`: melhora, piora, estável, `SEM_BASE`, saldo anterior `0.00`, saldo anterior negativo melhorando (`|saldoAnterior|`), precisão `BigDecimal` (`HALF_UP`).
   - `PontoAtencaoEvaluatorTest`: `CRITICO` (negativo), `ATENCAO` (zerado com movimento e categoria `>= 50%`), `INFO` (`< 50%`), `NEUTRO` (sem despesas).
   - `MovimentacaoServiceTest`: criação/edição válidas, incompatibilidade `tipo × categoria` em `POST` e `PUT` (`422`), `dataInicio > dataFim` (`400`), ID inexistente (`404`).
2. **Testes de Contrato Web (`@WebMvcTest` + `MockMvc`):**
   - `MovimentacaoControllerTest` e `DashboardControllerTest`: status `200`/`201`/`204`/`400`/`404`/`422`, payload `ProblemDetail`, validação de campos obrigatórios, valor `<= 0` e datas invertidas.
3. **Testes de Persistência (`@DataJpaTest` com H2 modo PostgreSQL + Flyway):**
   - `MovimentacaoRepositoryTest`: validação real de migrations `V1`/`V2` (11 categorias seed), constraint `CHECK (valor > 0)`, FK `categoria_id`, agregação por categoria, evolução mensal e ausência de N+1.
4. **Validação Front-end:**
   - `npm run lint` e `npm run build` sem erros; verificação de ausência de `var`, `==`, `alert()`, `confirm()`, `innerHTML`, `CancelToken` e warnings de `key`.
