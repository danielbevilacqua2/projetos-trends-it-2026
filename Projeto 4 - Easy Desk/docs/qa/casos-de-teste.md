# Matriz de Rastreabilidade e Casos de Teste — Easy Desk

## 1. Matriz de Rastreabilidade (100% de Cobertura)

| ID Requisito | Descrição Resumida | Caso de Uso / Fluxo | Casos de Teste Vinculados |
|---|---|---|---|
| `RF-001` | Cadastro estruturado com status inicial `Pendente` e validações | CU-01 Criar Chamado | `CT-001`, `CT-002` |
| `RF-002` | Visualização da fila, badges semânticos, contadores e estados vazios | CU-02 Visualizar Fila | `CT-003`, `CT-004` |
| `RF-003` | Transição de status (`Pendente` ↔ `Em Andamento` ↔ `Concluído`) e reabertura | CU-03 Atualizar Status | `CT-005`, `CT-006` |
| `RF-004` | Filtros combinados, busca textual, ordenação e limpeza de filtros | CU-04 Filtrar e Ordenar | `CT-007`, `CT-008` |
| `RF-005` | Edição de chamado aberto e exclusão com confirmação explícita | CU-05 Editar / Excluir | `CT-009`, `CT-010` |
| `RNF-001` | Clareza operacional, responsividade e acessibilidade | Qualidade / UI | `CT-011` |
| `RNF-002` | Feedback visual (toasts) e proteção contra duplo envio | Qualidade / Interação | `CT-012` |
| `RNF-003` | Persistência consistente em arquivo SQLite | Persistência | `CT-013` |
| `RNF-004` | Consultas parametrizadas (anti-SQLi) e renderização segura (anti-XSS) | Segurança | `CT-014` |
| `RI-001` *(Inverso)* | Nunca persistir chamado vazio, apenas espaços ou enum inválido | CU-01 / Exceção | `CT-015` |
| `RI-002` *(Inverso)* | Nunca ocultar silenciosamente chamado após mudar status com filtro ativo | CU-03 / Exceção | `CT-016` |
| `RI-003` *(Inverso)* | Nunca atualizar parcialmente a UI sem sincronizar badge, lista e contadores | CU-01..05 / Consistência | `CT-017` |
| `RI-004` *(Inverso)* | Clique único nunca deve excluir chamado sem confirmação prévia | CU-05 / Exceção | `CT-018` |
| `RI-005` *(Inverso)* | Nunca permitir edição direta de chamado com status `Concluído` | CU-05 / Exceção | `CT-019` |

---

## 2. Tabela de Casos de Teste (Regra 50/50)

| ID | Requisito / Cenário | Pré-condições | Dados de Entrada | Procedimento (Passos) | Resultado Esperado | Status |
|---|---|---|---|---|---|---|
| `CT-001` | `RF-001` — Fluxo Principal (Cadastro válido) | Fila vazia; API ativa | `solicitante: "Carlos Lima"`, `titulo: "Monitor piscando"`, `descricao: "Monitor da estação 12..."`, `categoria: "Hardware"`, `prioridade: "Alta"` | 1. Enviar `POST /api/tickets` (ou submeter modal). 2. Verificar resposta e listagem. | HTTP `201`, status `Pendente`, timestamps preenchidos, card listado e contadores atualizados. | `Aprovado` |
| `CT-002` | `RF-001` — Exceção / Valor Limite | Modal aberto ou API ativa | Campos com espaços (`"   "`), tamanhos fora do limite (`1`, `2`, `4` e `101`, `121`, `2001` chars) | 1. Tentar enviar formulário/requisição. 2. Verificar bloqueio e mensagens. | Bloqueio no cliente (sem `POST`) e HTTP `400` no servidor com mapa `fields`; 0 registros persistidos. | `Aprovado` |
| `CT-003` | `RF-002` — Listagem e Contadores Globais | 4 chamados com status e prioridades distintos | `GET /api/tickets` | 1. Carregar tela/endpoint. 2. Conferir badges e `summary`. | Todos os chamados listados com badges de prioridade/status e `summary` (`total: 4, pendente: 2, emAndamento: 1, concluido: 1`). | `Aprovado` |
| `CT-004` | `RF-002` — Estados Vazios | Banco vazio e depois banco populado com filtro sem match | Lista vazia e busca sem correspondência | 1. Abrir com 0 chamados. 2. Aplicar filtro sem resultado. | Mensagens distintas: "Nenhum chamado registrado ainda" vs. "Nenhum chamado encontrado para os filtros aplicados" com CTA `Limpar filtros`. | `Aprovado` |
| `CT-005` | `RF-003` — Evolução de Status | Chamado `#1` com status `Pendente` | `PATCH /api/tickets/1/status` (`Em Andamento`, depois `Concluído`) | 1. Acionar transição para `Em Andamento`. 2. Acionar `Concluir`. | Status atualizado na persistência, badge e contadores sincronizados imediatamente. | `Aprovado` |
| `CT-006` | `RF-003` — Reabertura de Chamado | Chamado `#1` com status `Concluído` | `PATCH /api/tickets/1/status` (`Pendente`) | 1. Acionar `Reabrir`. 2. Conferir `updated_at`, contadores e botão `Editar`. | Status volta a `Pendente`, contadores refletem mudança e edição é reabilitada. | `Aprovado` |
| `CT-007` | `RF-004` — Filtros Combinados e Busca | 4 chamados de categorias/prioridades variadas | `categoria=Rede&q=VPN` | 1. Aplicar filtros combinados. 2. Verificar lista, `totalFiltered` e `summary`. 3. Clicar em `Limpar filtros`. | Apenas chamados correspondentes exibidos (case-insensitive), `summary` permanece global e limpeza restaura a fila. | `Aprovado` |
| `CT-008` | `RF-004` — Ordenação por Prioridade e Data | 4 chamados com prioridades e datas distintas | `sort=priority_desc`, `created_asc`, `created_desc` | 1. Consultar com ordenação padrão. 2. Alternar para mais antigos e mais recentes. | Ordem exata: `Crítica > Alta > Média > Baixa`, depois cronológica crescente e decrescente. | `Aprovado` |
| `CT-009` | `RF-005` — Edição Permitida (Aberto) | Chamado em `Pendente` ou `Em Andamento` | `PUT /api/tickets/:id` com novo título/descrição válidos | 1. Enviar atualização. 2. Conferir persistência e `updated_at`. | HTTP `200`, campos atualizados e refletidos imediatamente na UI. | `Aprovado` |
| `CT-010` | `RF-005` — Exclusão com Confirmação | Chamado existente na lista | Clique em `Excluir` → `Cancelar`, depois `Excluir` → `Confirmar exclusão` | 1. Cancelar no modal. 2. Reabrir e confirmar exclusão. 3. Testar `DELETE` em ID inexistente. | Cancelar mantém registro; confirmar remove e zera contador; ID inexistente retorna HTTP `404`. | `Aprovado` |
| `CT-011` | `RNF-001` — Acessibilidade e Build Responsivo | Frontend compilado | Verificação de roles (`dialog`, `alert`, `status`), labels e CSS responsivo | 1. Executar `App.test.tsx` (queries acessíveis). 2. Rodar `tsc --noEmit && vite build`. | Controles rotulados, foco/atalho `Esc` nos modais e build limpo sem warnings de tipo. | `Aprovado` |
| `CT-012` | `RNF-002` — Feedback Visual e Previsibilidade | Ações de criação, transição e exclusão | Fluxos de escrita na UI | 1. Executar operações de escrita. 2. Verificar toasts e estados `disabled` durante loading. | Toasts claros em cada operação e botões travados durante requisição em voo. | `Aprovado` |
| `CT-013` | `RNF-003` — Persistência em Arquivo SQLite | Arquivo temporário `.sqlite` | Criação de chamado + fechamento e reabertura da conexão `DatabaseSync` | 1. Criar chamado. 2. Fechar conexão. 3. Reabrir arquivo e listar. | Registro preservado integralmente após reinício da conexão/servidor. | `Aprovado` |
| `CT-014` | `RNF-004` — Proteção SQL Injection | Banco com tabela `tickets` | `solicitante: "Robert'); DROP TABLE tickets;--"` e busca `q: "' OR 1=1; DROP TABLE tickets; --"` | 1. Inserir payload malicioso. 2. Pesquisar com payload SQLi. 3. Listar tabela. | Queries parametrizadas tratam input como texto literal; tabela intacta. | `Aprovado` |
| `CT-015` | `RI-001` — Bloqueio de Dados Inválidos (Camada Domínio + Banco) | Validador + SQLite `CHECK` constraints | Strings vazias/espaços e enums inválidos via API e via `INSERT` direto no SQLite | 1. Enviar payload inválido à API. 2. Tentar `INSERT` direto no banco. | API retorna `400` e banco lança erro de constraint `CHECK`. | `Aprovado` |
| `CT-016` | `RI-002` — Aviso ao Ocultar por Filtro Ativo | Filtro `Status = Pendente` ativo com chamado `#10` | Alterar status de `#10` para `Em Andamento` | 1. Clicar em `Iniciar`. 2. Verificar toast e clicar em `Mostrar todos`. | Toast explícito `"ocultado pelo filtro ativo"` + botão `Mostrar todos` que limpa o filtro e exibe o chamado. | `Aprovado (UI Automatizada)`* |
| `CT-017` | `RI-003` — Sincronização Atômica (Sem UI Parcial) | Operações `POST`, `PUT`, `PATCH`, `DELETE` | Mutações via API e UI | 1. Executar mutação. 2. Conferir retorno de `summary` e atualização simultânea na tela. | Badge, lista e contadores sempre sincronizados com a persistência. | `Aprovado` |
| `CT-018` | `RI-004` — Sem Exclusão por Clique Único | Chamado `#7` listado | 1 clique no botão `Excluir` | 1. Clicar em `Excluir`. 2. Verificar chamadas de rede. | Apenas abre o modal `Confirmar exclusão`; `DELETE` nunca é chamado sem confirmação explícita. | `Aprovado (UI Automatizada)`* |
| `CT-019` | `RI-005` — Sem Edição de Chamado Concluído | Chamado com status `Concluído` | Clique/inspeção do botão `Editar` e `PUT /api/tickets/:id` direto | 1. Verificar botão na UI. 2. Enviar `PUT` direto na API. | Botão `Editar` desabilitado com tooltip `"Reabra o chamado para editar"`; API retorna HTTP `409 Conflict`. | `Aprovado (UI + Integração)`* |

> \* **Nota de Ambiente:** `CT-016`, `CT-018` e `CT-019` foram validados com 100% de aprovação na suíte automatizada (`Vitest` + `Testing Library` + `Supertest`). A inspeção visual complementar no Google Chrome foi bloqueada por configuração de depuração remota indisponível no host (registrada em `docs/qa/incidentes.md` como `INC-002`).
