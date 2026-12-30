# Relatório de Incidentes — Easy Desk

| ID | CT / Requisito | Versão / Commit | Severidade | Prioridade | Status | Resumo |
|---|---|---|---|---|---|---|
| `INC-001` | `CT-001` / `RF-001` | `v1.0` (pré-commit) | `Cosmético` *(script de teste)* | `Normal` | `Fechado` | Falso positivo em `App.test.tsx`: `screen.getByLabelText(/Categoria/i)` encontrou dois `<select>` (FilterBar e Modal). |
| `INC-002` | `CT-016`, `CT-018`, `CT-019` *(Visual Browser)* | `v1.0` (pré-commit) | `Médio` *(ambiente externo)* | `Normal` | `Aberto` | Conexão do MCP `chrome_devtools` falhou por ausência de `DevToolsActivePort` (depuração remota do Chrome desabilitada no host). |

---

## Detalhamento dos Incidentes

### `INC-001` — Seletor ambíguo na suíte de testes de UI (Falso Positivo)
- **Classificação:** Erro de script de teste (não é defeito de produto).
- **Passos para Reprodução:**
  1. Executar `npm --prefix frontend test` na primeira versão de `frontend/src/App.test.tsx`.
  2. Abrir o modal de criação enquanto `FilterBar` está montado em segundo plano.
- **Dados de Entrada:** Query `screen.getByLabelText(/Categoria/i)` sem escopo no diálogo.
- **Resultado Esperado:** Selecionar o campo `Categoria` do modal de cadastro.
- **Resultado Obtido:** `TestingLibraryElementError: Found multiple elements with the text of: /Categoria/i` (`#filter-categoria` e `#ticket-categoria`).
- **Evidência:** Log de execução `vitest run` (`1 failed | 3 passed`).
- **Reteste / Regressão:** Corrigido escopando todas as interações do formulário em `within(screen.getByRole('dialog'))`. Reexecução completa (`npm test`) aprovada com `27/27` testes verdes (taxa de reabertura: `0%`).

---

### `INC-002` — Bloqueio de ambiente na validação visual via Chrome DevTools
- **Classificação:** Bloqueio de ambiente externo (não é defeito do Easy Desk).
- **Passos para Reprodução:**
  1. Subir `npm run dev` (API `http://localhost:3001` e Frontend `http://localhost:5173` ativos).
  2. Invocar o agente de browser (`chrome_devtools`) para acessar `http://localhost:5173`.
- **Resultado Esperado:** Conexão ao navegador Chrome e inspeção visual interativa de `RI-002`, `RI-005` e `RI-004`.
- **Resultado Obtido:** `Could not connect to Chrome. Cause: Could not find DevToolsActivePort for chrome at C:\Users\User\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`.
- **Mitigação / Evidência Substitutiva:** Os 3 fluxos (`RI-002`, `RI-005`, `RI-004`) foram integralmente validados na suíte automatizada de UI (`frontend/src/App.test.tsx`) e na API integrada (`backend/tests/tickets.integration.test.ts` + Smoke Test real).
- **Ação para Encerramento:** Ativar a depuração remota em `chrome://inspect/#remote-debugging` no Google Chrome e reexecutar a verificação visual caso desejado.
