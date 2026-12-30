# Design Técnico — Easy Desk (Sistema de Chamados Técnicos)

## 1. Visão Geral da Arquitetura
Arquitetura **full-stack leve**, pronta para rodar localmente com Node.js (sem Docker), dividida em dois módulos independentes com tipagem TypeScript:

```
Projeto 4 - Easy Desk/
├── package.json                  # Scripts raiz (dev, test, build)
├── specs/easy-desk/              # Documentação SDD (requirements, design, tasks)
├── backend/                      # API REST + persistência SQLite nativa (node:sqlite)
│   ├── data/                     # Banco local easy-desk.sqlite (ignorado no git)
│   └── src/
│       ├── db/database.ts        # Conexão SQLite (disco ou :memory:) + schema/constraints
│       ├── domain/ticket.ts      # Enums, tipos, validações e erros de domínio
│       ├── repositories/         # Consultas SQL parametrizadas e agregações
│       ├── services/             # Regras de negócio (ciclo de vida, bloqueio Concluído)
│       ├── routes/tickets.ts     # Endpoints HTTP REST
│       ├── app.ts                # Fábrica createApp(db) para produção e testes
│       └── server.ts             # Bootstrap HTTP (porta 3001)
└── frontend/                     # SPA React + Vite + TypeScript
    └── src/
        ├── types/ticket.ts       # Tipos e constantes de UI
        ├── services/api.ts       # Cliente HTTP + ApiError
        ├── components/           # SummaryBar, FilterBar, TicketList, TicketCard, Modais, Toast
        ├── App.tsx               # Orquestração de estado sincronizado
        └── styles/               # Design system limpo, responsivo e escaneável
```

### Decisões Técnicas
- **Persistência (`node:sqlite`):** Usa o módulo nativo `DatabaseSync` do Node.js (v26+), garantindo banco SQLite real em disco (`backend/data/easy-desk.sqlite`) sem dependências nativas C++ (`node-gyp`) no Windows e suporte instantâneo a `:memory:` nos testes.
- **Sincronização Atômica (RI-003):** Todo endpoint de leitura e escrita retorna o objeto `summary` (contadores globais atualizados direto do banco), eliminando dessincronização entre a lista de chamados e o painel de indicadores.
- **Proxy de Desenvolvimento:** O Vite faz proxy de `/api/*` para `http://localhost:3001`, evitando problemas de CORS em dev e simplificando o cliente HTTP.

---

## 2. Modelo de Dados (SQLite Schema)

Tabela única `tickets` com constraints de integridade no próprio banco (defesa em profundidade para `RI-001` e `RNF-004`):

```sql
CREATE TABLE IF NOT EXISTS tickets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  solicitante TEXT NOT NULL CHECK (length(trim(solicitante)) BETWEEN 2 AND 100),
  titulo TEXT NOT NULL CHECK (length(trim(titulo)) BETWEEN 3 AND 120),
  descricao TEXT NOT NULL CHECK (length(trim(descricao)) BETWEEN 5 AND 2000),
  categoria TEXT NOT NULL CHECK (categoria IN ('Hardware', 'Software', 'Rede', 'Manutenção', 'Outros')),
  prioridade TEXT NOT NULL CHECK (prioridade IN ('Baixa', 'Média', 'Alta', 'Crítica')),
  status TEXT NOT NULL DEFAULT 'Pendente' CHECK (status IN ('Pendente', 'Em Andamento', 'Concluído')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);
CREATE INDEX IF NOT EXISTS idx_tickets_prioridade ON tickets(prioridade);
CREATE INDEX IF NOT EXISTS idx_tickets_categoria ON tickets(categoria);
CREATE INDEX IF NOT EXISTS idx_tickets_created_at ON tickets(created_at);
```

### Entidades TypeScript
```ts
export type TicketCategory = 'Hardware' | 'Software' | 'Rede' | 'Manutenção' | 'Outros';
export type TicketPriority = 'Baixa' | 'Média' | 'Alta' | 'Crítica';
export type TicketStatus = 'Pendente' | 'Em Andamento' | 'Concluído';
export type TicketSort = 'priority_desc' | 'created_desc' | 'created_asc';

export interface Ticket {
  id: number;
  solicitante: string;
  titulo: string;
  descricao: string;
  categoria: TicketCategory;
  prioridade: TicketPriority;
  status: TicketStatus;
  created_at: string; // ISO-8601 UTC
  updated_at: string; // ISO-8601 UTC
}

export interface TicketSummary {
  total: number;
  pendente: number;
  emAndamento: number;
  concluido: number;
}
```

---

## 3. Contratos da API REST

Base URL: `/api`

| Método | Rota | Entrada | Resposta de Sucesso | Erros Esperados | Requisitos |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | — | `200 { status: "ok" }` | — | Smoke |
| `GET` | `/api/tickets` | Query opcional: `status`, `prioridade`, `categoria`, `q`, `sort` (`priority_desc` \| `created_desc` \| `created_asc`) | `200 { tickets: Ticket[], totalFiltered: number, summary: TicketSummary }` | `400` (parâmetro de filtro/sort inválido) | RF-002, RF-004 |
| `GET` | `/api/tickets/:id` | Path param `id` (inteiro positivo) | `200 { ticket: Ticket }` | `400` (ID inválido), `404` (não encontrado) | RF-002 |
| `POST` | `/api/tickets` | JSON: `{ solicitante, titulo, descricao, categoria, prioridade }` | `201 { ticket: Ticket, summary: TicketSummary }` | `400 { error, fields }` | RF-001, RI-001 |
| `PUT` | `/api/tickets/:id` | JSON: `{ solicitante, titulo, descricao, categoria, prioridade }` | `200 { ticket: Ticket, summary: TicketSummary }` | `400 { error, fields }`, `404`, `409 { error }` (se `Concluído`) | RF-005, RI-001, RI-005 |
| `PATCH` | `/api/tickets/:id/status` | JSON: `{ status: TicketStatus }` | `200 { ticket: Ticket, summary: TicketSummary }` | `400 { error, fields }`, `404` | RF-003, RI-001, RI-003 |
| `DELETE` | `/api/tickets/:id` | Path param `id` | `200 { deletedId: number, summary: TicketSummary }` | `400`, `404` | RF-005, RI-003 |

### Ordenação no SQL (`ORDER BY`)
- `priority_desc` (padrão):
  ```sql
  ORDER BY
    CASE prioridade
      WHEN 'Crítica' THEN 4
      WHEN 'Alta' THEN 3
      WHEN 'Média' THEN 2
      WHEN 'Baixa' THEN 1
    END DESC,
    created_at DESC,
    id DESC
  ```
- `created_desc`: `ORDER BY created_at DESC, id DESC`
- `created_asc`: `ORDER BY created_at ASC, id ASC`

---

## 4. Fluxo de Dados e Tratamento de Erros

### Backend
- Erros de domínio estruturados (`AppError` com `statusCode`, `message` e opcional `fields: Record<string, string>`):
  - `ValidationError` → HTTP `400` com mapa `fields` por campo inválido.
  - `NotFoundError` → HTTP `404`.
  - `ConflictError` → HTTP `409` (usado especificamente em `PUT /api/tickets/:id` quando `ticket.status === 'Concluído'`).
- Middleware global de erro captura exceções inesperadas e retorna HTTP `500` com mensagem genérica segura (sem vazar stack trace em produção).
- Todos os textos (`solicitante`, `titulo`, `descricao`) passam por `.trim()` antes da validação e persistência.

### Frontend
- **Fonte única de verdade:** Após qualquer operação de escrita (`POST`, `PUT`, `PATCH`, `DELETE`), a UI atualiza `summary` imediatamente e recarrega/reconcilia a lista com os filtros e ordenação ativos.
- **Proteção contra duplo envio (RNF-002):** Botões de submit/ação ficam desabilitados com estado de loading enquanto a requisição está em andamento.
- **Detecção de ocultação por filtro (RI-002):** Ao alterar o status de um chamado, se `filters.status` estiver preenchido e for diferente do `newStatus`, o toast informa: `"Chamado movido para '<newStatus>' e ocultado pelo filtro ativo."` com botão de ação `"Mostrar todos"`.
- **Bloqueio de edição em Concluído (RI-005):** O botão Editar no `TicketCard` fica desabilitado (`disabled`) com `title`/`aria-label` explicativo (`"Reabra o chamado para editar"`) quando `ticket.status === 'Concluído'`.
- **Exclusão segura (RI-004):** O botão Excluir no `TicketCard` **nunca** chama `DELETE`; ele apenas abre `DeleteConfirmModal` com o título do chamado e só dispara `DELETE` após clique explícito em `"Confirmar exclusão"`.

---

## 5. Estrutura de Componentes de UI (RNF-001)

| Componente | Responsabilidade |
| :--- | :--- |
| `Header` | Identidade do Easy Desk + botão primário `+ Novo Chamado` |
| `SummaryBar` | 4 cards de resumo (`Total`, `Pendente`, `Em Andamento`, `Concluído`). Clicar em um card aplica/alterna rapidamente o filtro de status |
| `FilterBar` | Selects de Status, Prioridade, Categoria, Ordenação + busca textual + chips de filtros ativos + botão `Limpar filtros` + indicador `"Exibindo X de Y"` |
| `TicketCard` | Card escaneável com faixa lateral colorida por prioridade (`Crítica` vermelho, `Alta` laranja, `Média` âmbar, `Baixa` azul/cinza), badges de Prioridade e Status, título, solicitante, categoria, descrição, timestamps e barra de ações (mudança rápida de status / reabrir, Editar, Excluir) |
| `TicketFormModal` | Formulário acessível para criação e edição com validação inline por campo e feedback de erro do servidor |
| `DeleteConfirmModal` | Modal de confirmação explícita com foco inicial seguro e cancelamento por `Esc` ou botão Cancelar |
| `ToastContainer` | Notificações temporárias (`role="status"` / `aria-live="polite"`) de sucesso, erro e aviso de filtro (com ação rápida) |

---

## 6. Estratégia de Testabilidade (Modelo V — Regra 50/50)

1. **Testes Unitários de Domínio (`backend/tests/domain.test.ts`):**
   - Testam funções puras de validação sem I/O.
   - Aplicam **Particionamento de Equivalência** e **Análise de Valor Limite** (strings com 1, 2, 100, 101 chars; somente espaços `"   "`; enums válidos e inválidos; tipos incorretos).
2. **Testes de Integração de API + SQLite (`backend/tests/tickets.integration.test.ts`):**
   - Cada teste instancia `createApp(createDatabase(':memory:'))` isolado (zero vazamento de estado entre testes).
   - Validam CRUD completo, persistência, constraints do banco, `409 Conflict` ao editar chamado `Concluído`, reabertura liberando edição, filtros combinados, ordenação por prioridade/data, busca case-insensitive, IDs inexistentes (`404`) e tentativas de SQL Injection.
3. **Testes de Interface e Fluxos (`frontend/src/App.test.tsx`):**
   - Validam renderização de fila e contadores, validação de formulário vazio (bloqueio antes de enviar), atualização simultânea de badge + contadores (RI-003), aviso ao mudar status com filtro ativo (RI-002), desabilitação de edição em `Concluído` (RI-005) e diálogo de confirmação/cancelamento de exclusão (RI-004).
4. **Smoke Test:** Verificação rápida de subida do backend (`GET /api/health`), criação/listagem/transição/exclusão e build de produção do frontend (`vite build`).
