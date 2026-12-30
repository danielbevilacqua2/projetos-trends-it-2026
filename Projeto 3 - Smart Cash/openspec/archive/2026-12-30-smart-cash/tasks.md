# Plano de Execução em 5 Camadas — Smart Cash

**Projeto:** Smart Cash — Residência TrendiIT 2026  
**Specs de Referência:** [requirements.md](./requirements.md) | [design.md](./design.md)  
**Estratégia:** Fatias verticais pequenas e verificáveis, seguindo estritamente as 5 camadas obrigatórias.  
**Regra de Paralelismo:** Tarefas marcadas como `Paralelizável (pós-contrato)` podem rodar em paralelo entre `backend/` e `frontend/` (ex.: em *worktrees*/branches separados) após a conclusão da Camada 1 / congelamento do contrato REST.

---

## Camada 1 — Domínio e Modelagem

- [x] **T1.1 — Inicializar projeto Back-end Maven (Spring Boot 3.5.6 + Java 25), perfis `dev`/`prod`/`test` e migrations Flyway `V1`/`V2`**
  - **Cobertura:** `RF-01`, `RNF-01`, `RNF-02`, `RNF-06`, `RNF-08`, `RN-02`
  - **Arquivos:** `.gitignore`, `backend/pom.xml`, `backend/src/main/java/com/trendsit/smartcash/SmartCashApplication.java`, `backend/src/main/resources/application.yml`, `application-dev.yml`, `application-prod.yml`, `db/migration/V1__create_schema.sql`, `db/migration/V2__seed_categorias.sql`, `backend/src/test/resources/application-test.yml`, `backend/src/test/java/com/trendsit/smartcash/SmartCashApplicationTests.java`
  - **Executor recomendado:** `Neon` (setup crítico de compatibilidade JDK 25 / Maven / Surefire)
  - **Execução:** `Sequencial` (base para todo o back-end)
  - **Critério de aceite:** `mvn -f backend/pom.xml test` conclui com código `0` no Temurin 25 LTS (`Tests run: 1, Failures: 0, Errors: 0`), aplicando `V1`/`V2` e validando as 11 categorias seed.

- [x] **T1.2 — Criar Entidades JPA, Repositories e testes `@DataJpaTest`**
  - **Cobertura:** `RF-01`, `RNF-02`, `RI-01`, `RI-02`, `RN-02`
  - **Arquivos:** `domain/TipoMovimentacao.java`, `domain/Categoria.java`, `domain/Movimentacao.java`, `repository/DespesaPorCategoriaProjection.java`, `repository/CategoriaRepository.java`, `repository/MovimentacaoRepository.java`, `test/.../repository/MovimentacaoRepositoryTest.java`
  - **Notas técnicas:** Projeção tipada (`record`/interface, sem `List<Object[]>`); em `SUM(m.valor)` evitar literal inteiro `0` no `COALESCE` (retornar `BigDecimal` nullable ou usar `0.00` portável H2/PostgreSQL); isolar teste de violação de `CHECK (valor > 0)` em `@Test` próprio.
  - **Executor recomendado:** `Carbon` / subagente
  - **Execução:** `Sequencial` (depende de T1.1)
  - **Critério de aceite:** Teste `@DataJpaTest` confirma execução de `V1` e `V2` (exatamente 11 categorias seed), rejeição de `valor <= 0` pela constraint `CHECK` e integridade de FK.

- [x] **T1.3 — Criar DTOs (`record`), Exceções de Domínio e `GlobalExceptionHandler` (`ProblemDetail`)**
  - **Cobertura:** `RF-01`..`RF-09`, `RNF-03`, `RI-08`
  - **Arquivos:** `dto/CategoriaResponse.java`, `dto/MovimentacaoRequest.java`, `dto/MovimentacaoResponse.java`, `dto/DashboardResumoResponse.java` (e sub-records), `exception/RecursoNaoEncontradoException.java`, `exception/RegraNegocioException.java`, `exception/PeriodoInvalidoException.java`, `exception/GlobalExceptionHandler.java`
  - **Executor recomendado:** `Carbon` / subagente
  - **Execução:** `Sequencial` (depende de T1.2; congela o contrato REST)
  - **Critério de aceite:** `mvn -f backend/pom.xml test-compile` passa com sucesso e todos os campos monetários usam `BigDecimal`.

> **Marco Git #1:** `feat(domain): bootstrap Spring Boot, Flyway 3FN schema, seed categories and REST DTOs`

---

## Camada 2 — Estrutura Base de Tela

- [x] **T2.1 — Inicializar projeto Front-end Vite + React 19.2 + PrimeReact + Chart.js + Axios**
  - **Cobertura:** `RNF-04`, `RNF-05`, `RNF-08`, `RI-07`, `RI-08`
  - **Arquivos:** `frontend/package.json`, `frontend/vite.config.js`, `frontend/.env.example`, `frontend/.env`, `frontend/index.html`, `frontend/src/main.jsx`, `frontend/src/services/http/apiClient.js`, `frontend/src/styles/dashboard.css`
  - **Executor recomendado:** `Neon` (validação de *peer dependencies* React 19.2 + PrimeReact no Node `v26.15.1`)
  - **Execução:** `Paralelizável (pós-contrato)` com T3.1/T3.2
  - **Critério de aceite:** `npm --prefix frontend run build` conclui com código `0` sem erros de resolução de dependências.

- [x] **T2.2 — Construir layout responsivo Mobile-First e esqueletos dos componentes do Dashboard**
  - **Cobertura:** `RF-10`, `RNF-04`, `RNF-05`
  - **Arquivos:** `frontend/src/App.jsx`, `components/HeaderBar.jsx`, `components/PeriodFilterBar.jsx`, `components/SummaryCards.jsx`, `components/AttentionBanner.jsx`, `components/TransactionForm.jsx`, `components/ChartsSection.jsx`, `components/TransactionsTable.jsx`
  - **Executor recomendado:** `Carbon` / subagente
  - **Execução:** `Sequencial` (depende de T2.1; paralelizável com Camada 3 do back-end)
  - **Critério de aceite:** `npm --prefix frontend run build` passa com código `0`; todos os componentes em `PascalCase`, usando exclusivamente PrimeReact + CSS Mobile-First, com `<label htmlFor>` e sem `alert()`/`var`/`innerHTML`.

> **Marco Git #2:** `feat(frontend): initialize React 19.2 Vite PrimeReact app and Mobile-First dashboard layout`

---

## Camada 3 — Fluxo de Dados e Cálculos

- [x] **T3.1 — Implementar `CategoriaService`, `MovimentacaoService` e seus Controllers REST**
  - **Cobertura:** `RF-01`, `RF-02`, `RF-03`, `RF-04`, `RF-05`, `RN-03`, `RI-01`, `RI-03`, `RI-04`
  - **Arquivos:** `service/CategoriaService.java`, `service/MovimentacaoService.java`, `controller/CategoriaController.java`, `controller/MovimentacaoController.java`, `config/CorsConfig.java`
  - **Executor recomendado:** `Carbon` / subagente
  - **Execução:** `Paralelizável (pós-contrato)` com Camada 2 do front-end
  - **Critério de aceite:** `mvn -f backend/pom.xml test` executa testes de `MovimentacaoService` e `MovimentacaoController` validando CRUD completo, `422` em divergência `tipo × categoria` tanto em `POST` quanto em `PUT`, `400` em `dataInicio > dataFim` e `404` para ID inexistente.

- [x] **T3.2 — Implementar motor de cálculos (`TendenciaSaldoCalculator`, `PontoAtencaoEvaluator`, `DashboardResumoService`, `DashboardController`)**
  - **Cobertura:** `RF-06`, `RF-07`, `RF-08`, `RF-09`, `RN-01`, `RN-04`..`RN-09`, `RI-02`, `RI-06`
  - **Arquivos:** `service/TendenciaSaldoCalculator.java`, `service/PontoAtencaoEvaluator.java`, `service/DashboardResumoService.java`, `controller/DashboardController.java`
  - **Executor recomendado:** `Carbon` / subagente (revisão rigorosa por `Neon`)
  - **Execução:** `Sequencial` (depende de T3.1)
  - **Critério de aceite:** `mvn -f backend/pom.xml test` valida com `BigDecimal` (`scale=2`, `HALF_UP`): saldo líquido, despesas por categoria (com desempate alfabético), tendência com `|saldoAnterior|` para déficit negativo, `SEM_BASE` sem divisão por zero, ponto de atenção (`>= 50%` e déficit) e evolução de 6 meses com zero-fill.

> **Marco Git #3:** `feat(backend): implement CRUD endpoints and BigDecimal financial analytics engine`

---

## Camada 4 — Atualização Dinâmica

- [x] **T4.1 — Implementar camada de serviços Axios e hook `useSmartCashDashboard` (`Promise.all` + `AbortController`)**
  - **Cobertura:** `RF-01`, `RF-03`, `RF-10`, `RNF-04`, `RI-05`, `RI-07`
  - **Arquivos:** `frontend/src/services/categoriaService.js`, `movimentacaoService.js`, `dashboardService.js`, `utils/dateRanges.js`, `hooks/useSmartCashDashboard.js`
  - **Executor recomendado:** `Carbon` / subagente
  - **Execução:** `Sequencial` (depende de T2.2 e T3.2 para integração ponta a ponta)
  - **Critério de aceite:** `npm --prefix frontend run build` passa; `useSmartCashDashboard` usa `Promise.all` + `AbortController`, `loading` encerrado em `finally`, tratamento seguro de `error.response` e atualizações funcionais de estado.

- [x] **T4.2 — Conectar CRUD completo (Cadastro, Edição, Exclusão com `ConfirmDialog`), `<Activity>` e Gráficos (`Donut` + `Barras 6m`)**
  - **Cobertura:** `RF-02`, `RF-04`, `RF-05`, `RF-10`, `RI-05`, `RI-07`
  - **Arquivos:** `frontend/src/App.jsx`, `components/TransactionForm.jsx`, `components/SummaryCards.jsx`, `components/AttentionBanner.jsx`, `components/ChartsSection.jsx`, `components/TransactionsTable.jsx`
  - **Executor recomendado:** `Carbon` / subagente
  - **Execução:** `Sequencial` (depende de T4.1)
  - **Critério de aceite:** `npm --prefix frontend run build` passa; toda criação, edição ou exclusão confirmada dispara ressincronização completa de cards, tabela, gráficos e ponto de atenção; `<Activity>` preserva o rascunho do formulário ao recolher/expandir.

> **Marco Git #4:** `feat(frontend): integrate Axios services, synchronized dashboard state and Chart.js visualizations`

---

## Camada 5 — Refinamento, Filtros, Formatação Monetária, Docker e Testes

- [x] **T5.1 — Refinar filtros (Mês/Ano + intervalo customizado + tipo + categoria), formatação BRL e estados de UX/acessibilidade**
  - **Cobertura:** `RF-03`, `RF-10`, `RNF-01`, `RNF-05`, `RI-04`, `RI-07`
  - **Arquivos:** `frontend/src/utils/formatters.js`, `components/PeriodFilterBar.jsx`, `components/TransactionsTable.jsx`, `styles/dashboard.css`
  - **Executor recomendado:** `Carbon` / subagente
  - **Execução:** `Paralelizável` com T5.2 e T5.3
  - **Critério de aceite:** `npm --prefix frontend run lint` e `npm --prefix frontend run build` passam com 0 erros; valores exibidos via `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`; validação inline para `dataInicio > dataFim` e estados vazios amigáveis.

- [x] **T5.2 — Completar suíte de testes Back-end (Unidade + `@WebMvcTest` + `@DataJpaTest` + `@SpringBootTest`)**
  - **Cobertura:** `RF-01`..`RF-09`, `RNF-07`, `RI-01`..`RI-06`
  - **Arquivos:** `backend/src/test/java/com/trendsit/smartcash/service/TendenciaSaldoCalculatorTest.java`, `PontoAtencaoEvaluatorTest.java`, `MovimentacaoServiceTest.java`, `controller/MovimentacaoControllerTest.java`, `controller/DashboardControllerTest.java`, `repository/MovimentacaoRepositoryTest.java`
  - **Executor recomendado:** `Carbon` / subagente (auditoria de casos 50/50 por `Neon`)
  - **Execução:** `Paralelizável` com T5.1 e T5.3
  - **Critério de aceite:** `mvn -f backend/pom.xml test` executa toda a pirâmide de testes com `0` falhas e `0` erros.

- [x] **T5.3 — Criar artefatos Docker multi-stage não-root, `.dockerignore`, `.env.example` e `docker-compose.yml`**
  - **Cobertura:** `RNF-06`, `RNF-08`
  - **Arquivos:** `backend/Dockerfile`, `backend/.dockerignore`, `frontend/Dockerfile`, `frontend/.dockerignore`, `frontend/nginx.conf`, `.env.example`, `docker-compose.yml`
  - **Executor recomendado:** `Neon`
  - **Execução:** `Paralelizável` com T5.1 e T5.2
  - **Critério de aceite:** Dockerfiles multi-stage sem usuário root, zero segredos hardcoded, `healthcheck` configurado para `db` e `backend` (validação de runtime `docker compose up --build` condicionada à instalação local do Docker).

> **Marco Git #5:** `feat(quality): add BRL formatting, full filter refinements, backend test suite and Docker setup`

- [x] **T5.4 — Auditoria Final Read-Only (`/qa-sdd` Modo Verify) e geração do `README.md`**
  - **Cobertura:** `RNF-07`, `RNF-09`
  - **Arquivos:** `README.md`, arquivamento em `openspec/archive/2026-12-30-smart-cash/`
  - **Executor recomendado:** `Neon`
  - **Execução:** `Sequencial` (última tarefa)
  - **Critério de aceite:** `0` problemas críticos na auditoria `/qa-sdd` (veredito `APROVADO PARA ARCHIVE`; warning não bloqueante de serialização direta de `PageImpl` no Spring Data 3.5 aceito para evolução V2 com `VIA_DTO`), `100%` das tarefas concluídas (`12/12`), `59/59` testes Maven verdes, `npm run lint`/`build` limpos e mínimo de 5 commits semânticos (10+ commits reais).

> **Marco Git #6:** `docs(readme): document Smart Cash architecture, local dev and Docker instructions`
