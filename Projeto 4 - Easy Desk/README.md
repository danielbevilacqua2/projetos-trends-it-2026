# Easy Desk — Sistema de Chamados Técnicos

Aplicação full-stack leve para centralizar o registro, acompanhamento e ciclo de vida de chamados técnicos, manutenções e incidentes operacionais.

## Arquitetura
- **Backend (`backend/`):** Node.js + Express + TypeScript + SQLite nativo (`node:sqlite`, sem dependências C++).
- **Frontend (`frontend/`):** React + Vite + TypeScript com interface responsiva e escaneável.
- **Documentação SDD + QA (`specs/easy-desk/`):** `requirements.md`, `design.md` e `tasks.md`.

## Requisitos Atendidos
- **RF-001:** Cadastro estruturado de chamados com validação em cliente e servidor (status inicial `Pendente` + timestamps).
- **RF-002:** Fila de chamados com destaque visual por prioridade/status, contadores globais e estados vazios distintos.
- **RF-003:** Ciclo de vida (`Pendente` ↔ `Em Andamento` ↔ `Concluído`) com reabertura e sincronização imediata da UI.
- **RF-004:** Filtros combinados (Status, Prioridade, Categoria, busca textual), chips ativos, ordenação por urgência ou data e botão "Limpar filtros".
- **RF-005:** Edição bloqueada em chamados `Concluído` (UI desabilitada + HTTP `409 Conflict`, reabilitada ao reabrir) e exclusão protegida por diálogo de confirmação explícito.

## Como Executar Localmente

> **Pré-requisito:** Node.js 22.13+ (testado em Node v26).

1. Instale as dependências (raiz, backend e frontend):
   ```bash
   npm run install:all
   ```
2. Inicie API + Frontend juntos em modo desenvolvimento:
   ```bash
   npm run dev
   ```
   - **Frontend:** http://localhost:5173
   - **API:** http://localhost:3001/api/health
   - **Banco SQLite:** `backend/data/easy-desk.sqlite` (criado automaticamente)

## Testes Automatizados e Build
- Executar toda a suíte (unitários, integração API + SQLite e testes de UI):
  ```bash
  npm test
  ```
- Validar typecheck do backend e build de produção do frontend:
  ```bash
  npm run build
  ```
