# Relatório de Incidentes (Defeitos / Bugs) — Connect Hub

| ID | CT / Requisito | Versão | Severidade | Prioridade | Status | Resumo |
|---|---|---|---|---|---|---|
| `INC-001` | `CT-018` / `CT-019` (Setup de Teste) | `v1.0-dev` | `Médio` *(Falso Positivo de Ambiente)* | `Alta` | `Fechado` | `localStorage` indefinido no ambiente Vitest + jsdom sob Node.js `v26.15.1` |
| `INC-002` | Build Frontend (`RNF-004`) | `v1.0-dev` | `Médio` | `Alta` | `Fechado` | Erro `TS2339` em `import.meta.env` durante `tsc --noEmit` no frontend |

> **Nota de Segurança:** Nenhum defeito funcional ou de segurança (`RF-001`..`RF-005`, `RI-001`..`RI-005`) foi encontrado no backend ou no controle de acesso. Os dois incidentes abaixo ocorreram em configuração de ambiente/tipagem durante a fase de validação e foram corrigidos com reteste 100% aprovado.

---

## Detalhamento do Incidente (`INC-001`)
- **Passos para Reprodução:**
  1. Executar `npm --prefix frontend test` em ambiente Node.js `v26.15.1` com `jsdom`.
  2. Observar a chamada `localStorage.clear()` / `localStorage.setItem()` em `src/test/setup.ts` e `src/__tests__/App.test.tsx`.
- **Dados de Entrada:** Execução da suíte `vitest run` sem flag `--localstorage-file`.
- **Resultado Esperado:** `localStorage` disponível via `jsdom` durante os testes de componentes React.
- **Resultado Obtido:** `TypeError: Cannot read properties of undefined (reading 'clear')` acompanhado de `ExperimentalWarning: localStorage is not available because --localstorage-file was not provided`.
- **Evidência:** Log da 1ª execução do frontend (`5 failed` em `src/test/setup.ts:7:16`).
- **Correção e Reteste / Regressão:** Adicionado polyfill in-memory determinístico de `Storage` em `frontend/src/test/setup.ts` quando `globalThis.localStorage?.getItem` não está disponível. Reteste executado em `30/12/2026`: **5/5 testes frontend aprovados**.

---

## Detalhamento do Incidente (`INC-002`)
- **Passos para Reprodução:**
  1. Executar `npm run build` (`npm --prefix frontend run build` -> `tsc --noEmit && vite build`).
- **Dados de Entrada:** Código de `frontend/src/services/api.ts` acessando `import.meta.env.VITE_API_URL`.
- **Resultado Esperado:** Checagem TypeScript e bundle Vite concluídos com código de saída `0`.
- **Resultado Obtido:** `src/services/api.ts(22,35): error TS2339: Property 'env' does not exist on type 'ImportMeta'.`
- **Evidência:** Saída do `tsc --noEmit` no frontend antes da criação de `vite-env.d.ts`.
- **Correção e Reteste / Regressão:** Criado `frontend/src/vite-env.d.ts` com `/// <reference types="vite/client" />`. Reteste executado em `30/12/2026`: `tsc --noEmit` e `vite build` concluídos com sucesso (`1598 modules transformed`, código `0`).
