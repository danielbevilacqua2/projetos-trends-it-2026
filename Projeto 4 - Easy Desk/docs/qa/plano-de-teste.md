# Plano de Teste — Easy Desk

- **ID do Plano:** `PT-EASY-DESK-v1.0`
- **Versão da Spec (`requirements.md` / `design.md`):** `v1.0` (Iteração Inicial — `specs/easy-desk/`)
- **Objetivo:** Validar a aderência da entrega inicial do sistema **Easy Desk** aos Requisitos Funcionais (`RF-001` a `RF-005`), Requisitos Não Funcionais (`RNF-001` a `RNF-004`) e Requisitos Inversos (`RI-001` a `RI-005`), garantindo integridade de persistência em SQLite, sincronização da interface e prevenção de regressões.

---

## Escopo
- **Recursos a Serem Testados:**
  - `RF-001`: Cadastro estruturado de chamados, status inicial automático `Pendente`, timestamps e validações de entrada.
  - `RF-002`: Visualização da fila, badges semânticos de prioridade/status, contadores globais e estados vazios.
  - `RF-003`: Ciclo de vida (`Pendente` ↔ `Em Andamento` ↔ `Concluído`), reabertura e sincronização imediata da UI.
  - `RF-004`: Filtros combinados (`status`, `prioridade`, `categoria`, busca textual `q`), ordenação (`priority_desc`, `created_desc`, `created_asc`), chips ativos e limpeza de filtros.
  - `RF-005`: Edição de chamados abertos, bloqueio de edição em `Concluído` (`409 Conflict` + botão desabilitado) e exclusão mediante confirmação explícita.
  - `RNF-001` a `RNF-004`: Clareza operacional/acessibilidade, feedback/loading previsível, persistência em SQLite e proteção contra SQL Injection/XSS.
  - `RI-001` a `RI-005`: Todos os estados proibidos da especificação.
- **Recursos a Não Serem Testados (com justificativa):**
  - Autenticação/RBAC multi-tenant, cálculo de SLA, anexos e integrações externas — explicitamente fora de escopo em `requirements.md`.
  - Teste de carga/estresse massivo (JMeter/k6) — adiado por não haver RNF de alta concorrência nesta entrega local.

---

## Estratégia e Níveis
| Nível / Tipo | Técnica | Ferramenta | Critério de Cobertura |
|---|---|---|---|
| Unidade (Backend Domínio) | Caixa Branca + Particionamento de Equivalência + Valor Limite (50/50) | `Vitest` (`backend/tests/domain.test.ts`) | 100% dos validadores, limites de caracteres, enums e parsing de ID |
| Integração (API + SQLite) | Caixa Cinza com banco isolado `:memory:` e arquivo temporário | `Vitest` + `Supertest` (`backend/tests/tickets.integration.test.ts`) | 100% dos endpoints, constraints `CHECK`, `409 Conflict`, filtros, ordenação e SQLi |
| Funcional / UI (Frontend) | Caixa Preta (50/50) em fluxos críticos de interação | `Vitest` + `@testing-library/react` + `jsdom` (`frontend/src/App.test.tsx`) | Validação de formulário, `RI-002`, `RI-003`, `RI-004` e `RI-005` |
| Fumaça (Smoke Test) | Ponta a ponta contra servidor HTTP real + SQLite em disco | PowerShell + `Invoke-RestMethod` + `tsx` | Healthcheck, `POST` → `PATCH` → `DELETE` sem erro |
| Validação Visual (Browser) | Exploratória guiada em navegador real | Chrome DevTools (`http://localhost:5173`) | Verificação visual dos 3 fluxos críticos (`RI-002`, `RI-005`, `RI-004`) |

---

## Critérios de Controle
- **Entrada:** Specs (`requirements.md`, `design.md`, `tasks.md`) auditadas e aprovadas, dependências instaladas e typecheck (`tsc --noEmit`) limpo.
- **Saída (Conclusão):** 100% dos casos de teste automatizados executados e aprovados, Smoke Test verde, build de produção sem erros e 0 defeitos `Críticos` ou `Alto Risco` abertos no produto.
- **Suspensão:** Falha no build/typecheck, quebra no Smoke Test ou indisponibilidade do ambiente de execução.
- **Retomada:** Correção aplicada e reexecução integral da suíte de regressão + Smoke Test.

---

## Ambiente, Massa de Dados e Riscos
- **Ambiente:** Windows, Node.js `v26.15.1`, npm `11.21.3`, SQLite nativo (`node:sqlite`), React 19 + Vite 6.
- **Massa de Dados:**
  - Válidos: chamados combinando todas as categorias (`Hardware`, `Software`, `Rede`, `Manutenção`, `Outros`), prioridades (`Baixa`, `Média`, `Alta`, `Crítica`) e status.
  - Valores-limite: `solicitante` (1, 2, 100, 101 chars), `titulo` (2, 3, 120, 121 chars), `descricao` (4, 5, 2000, 2001 chars).
  - Inválidos / Exceção: strings somente espaços (`"   "`), enums fora da lista, IDs `0`/`-5`/`1.5`/`abc`, payloads de SQL Injection (`' OR 1=1; DROP TABLE tickets; --`).
- **Riscos e Contingências:**
  - *Risco:* Indisponibilidade de conexão com Chrome DevTools remoto para inspeção visual automatizada.
  - *Contingência:* Cobertura funcional equivalente garantida na suíte `@testing-library/react` (`App.test.tsx`) + Smoke Test real da API, mantendo a inspeção visual manual/browser registrada como pendência de ambiente.
