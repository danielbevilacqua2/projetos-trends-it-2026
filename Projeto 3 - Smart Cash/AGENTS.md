# AGENTS.md — Invariantes Técnicos do Projeto Smart Cash

Este arquivo define as regras inegociáveis do projeto **Smart Cash** (Residência TrendiIT 2026) para manter consistência entre sessões de orquestração (`Neon`) e execução (`Carbon` / subagentes).

## Escopo e Governança SDD
- Specs oficiais em `openspec/changes/smart-cash/{requirements,design,tasks}.md`.
- Executar estritamente na ordem das **5 camadas** de `tasks.md`; marcar `[x]` apenas após validação real por comando (`mvn test` / `npm run build`).
- **Fora de escopo (NUNCA implementar no MVP):** JWT/autenticação, RBAC/múltiplos usuários, transferências entre contas, múltiplas carteiras, CRUD dinâmico de categorias.

## Invariantes de Banco de Dados (3FN + Flyway)
- Tabelas normalizadas `categoria` e `movimentacao` (`V1__create_schema.sql` somente DDL; `V2__seed_categorias.sql` somente DML com 11 categorias).
- Valores monetários em `DECIMAL(12,2)` com `CHECK (valor > 0)`.
- SQL compatível com **PostgreSQL 16** (`prod`) e **H2 em arquivo modo PostgreSQL** (`dev`/testes).
- Leituras com `@Transactional(readOnly = true)` e escritas com `@Transactional`; evitar N+1 com `@EntityGraph` / `JOIN FETCH`.

## Invariantes de Back-end (Java 25 + Spring Boot 3.5)
- **Zero `double`/`float`** em cálculos monetários: usar exclusivamente `BigDecimal` (`scale = 2`, `RoundingMode.HALF_UP`).
- **Zero Lombok** no MVP (compatibilidade direta com JDK 25): usar Java `record` para DTOs e construtores/getters explícitos nas entidades.
- **Injeção por construtor** (`private final`), sem Singleton estático manual e sem padrões GoF artificiais.
- Validar compatibilidade `tipo × categoria` tanto em `POST` quanto em `PUT` (retornando `422 Unprocessable Entity` via `ProblemDetail`).
- Validar `dataInicio <= dataFim` (retornando `400 Bad Request`).
- Tendência de saldo: usar `|saldoAnterior|` no denominador; nunca dividir por zero (`SEM_BASE` ou `variacaoPercentual = null`).
- Evolução mensal: sempre retornar 6 meses contínuos encerrando em `dataFim` com **zero-fill** (`0.00`).
- Ponto de atenção: `CRITICO` se `despesas > receitas`; `ATENCAO` se `despesas == receitas > 0` ou maior categoria `>= 50%`; `INFO` se `< 50%`; `NEUTRO` se `despesas == 0`.

## Invariantes de Front-end (React 19.2 + Vite + PrimeReact + Chart.js + Axios)
- **Biblioteca única de UI:** `PrimeReact` (+ `primeicons` e `chart.js`). Não misturar MUI ou Bootstrap.
- Componentes em `PascalCase`, `<StrictMode>`, `useState` funcional (`prev => ...`), `key={item.id}`, formulários controlados com `<label htmlFor>` e `e.preventDefault()`.
- Formatação monetária exclusiva com `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`.
- Cliente HTTP isolado via `axios.create` em `src/services/http/apiClient.js` com `VITE_API_BASE_URL`.
- Sincronização integral via `Promise.all` + `AbortController`, `loading` encerrado em `finally` e checagem segura de `error.response`.
- **Proibido:** `var`, `==`, `eval()`, `innerHTML` dinâmico, `alert()`, `confirm()`, `prompt()`, `CancelToken`, `axios.all`.

## Verificação Obrigatória por Entrega
- Back-end: `mvn -f backend/pom.xml test` (JUnit 5 + Mockito + `@WebMvcTest` + `@DataJpaTest`).
- Front-end: `npm --prefix frontend run lint` e `npm --prefix frontend run build`.
- Git: commits semânticos progressivos por camada (mínimo de 5 commits no repositório de `Projeto 3 - Smart Cash/`).
