# Especificação de Requisitos — Easy Desk (Sistema de Chamados Técnicos)

## 1. Visão Geral e Objetivo de Negócio
Centralizar o registro, acompanhamento e organização de chamados técnicos, manutenções e pequenos incidentes operacionais, eliminando o controle fragmentado por mensagens informais ou memória. O sistema representa claramente o **ciclo de vida** de cada demanda e oferece leitura rápida do estado atual da operação.

### Atores
- **Operador / Técnico de Suporte (Usuário Único):** Cadastra, visualiza, filtra, ordena, atualiza o status, edita e exclui chamados operacionais.

### Escopo
- **Incluído:** Cadastro estruturado de chamados, visualização clara da fila, contadores operacionais, controle de ciclo de vida (status + reabertura), categorização/prioridade, filtros combinados, busca textual, ordenação, edição (com bloqueio em chamados concluídos), exclusão com confirmação explícita e persistência em banco SQLite via API REST.
- **Fora de Escopo (Não implementar):** Múltiplos departamentos, cálculos complexos de SLA, autenticação/autorização avançada (RBAC multi-tenant), anexos de arquivo e integrações com sistemas externos.

---

## 2. Requisitos Funcionais (RF)

### RF-001 — Cadastro Estruturado de Chamados
O sistema deve permitir registrar um novo chamado contendo:
- **Nome do Solicitante** (`solicitante`): obrigatório, 2 a 100 caracteres após `trim()`.
- **Título / Identificação** (`titulo`): obrigatório, 3 a 120 caracteres após `trim()`.
- **Descrição do Problema** (`descricao`): obrigatório, 5 a 2000 caracteres após `trim()`.
- **Categoria** (`categoria`): obrigatório, valores permitidos: `Hardware`, `Software`, `Rede`, `Manutenção`, `Outros`.
- **Prioridade** (`prioridade`): obrigatório, valores permitidos: `Baixa`, `Média`, `Alta`, `Crítica`.

Todo chamado nasce automaticamente com `status = "Pendente"`, `created_at` e `updated_at` preenchidos pelo servidor (ISO-8601 UTC).

- **Critério de Aceite 1 (Fluxo Principal):**
  - **Dado** que o usuário preenche todos os campos obrigatórios com dados válidos
  - **Quando** submeter o formulário de cadastro
  - **Então** o chamado deve ser persistido no banco com status `Pendente`, aparecer imediatamente na fila (respeitando filtros/ordenação ativos), atualizar os contadores e exibir feedback visual de confirmação.
- **Critério de Aceite 2 (Validação de Campos):**
  - **Dado** que o usuário tente enviar o formulário com solicitante, título ou descrição vazios (ou compostos apenas por espaços em branco), ou fora dos limites de tamanho
  - **Quando** clicar em cadastrar
  - **Então** o sistema deve bloquear o envio (no cliente e no servidor, retornando HTTP `400`), não persistir nenhum registro e indicar claramente por campo o que precisa ser corrigido.

---

### RF-002 — Visualização Clara da Fila de Chamados e Contadores
O sistema deve exibir os chamados registrados em uma interface legível e escaneável, destacando visualmente (por cor e badge semântico) a **Prioridade**, o **Status atual**, o **Título**, o **Solicitante**, a **Categoria** e a **Data/Hora de abertura** (e de atualização, quando aplicável).

No topo do painel, o sistema deve exibir **contadores operacionais globais** (Total, `Pendente`, `Em Andamento`, `Concluído`) e indicar quantos chamados correspondem aos filtros atuais quando houver filtro aplicado.

- **Critério de Aceite 1 (Listagem e Destaque Visual):**
  - **Dado** que existem chamados cadastrados no sistema
  - **Quando** o usuário acessar a tela principal
  - **Então** todos os chamados devem ser listados com diferenciação visual imediata entre prioridades (`Baixa`, `Média`, `Alta`, `Crítica`) e status (`Pendente`, `Em Andamento`, `Concluído`), além dos contadores resumidos atualizados.
- **Critério de Aceite 2 (Estados Vazios):**
  - **Dado** que não há chamados cadastrados (ou nenhum chamado corresponde aos filtros ativos)
  - **Quando** a lista for renderizada
  - **Então** o sistema deve exibir um estado vazio claro, diferenciando "nenhum chamado registrado ainda" de "nenhum resultado para os filtros aplicados" (oferecendo ação rápida para limpar filtros).

---

### RF-003 — Controle de Ciclo de Vida (Transição de Status e Reabertura)
O sistema deve permitir evoluir o status de um chamado entre as etapas: **`Pendente`** → **`Em Andamento`** → **`Concluído`**, permitindo também **reabrir** um chamado `Concluído` (para `Pendente` ou `Em Andamento`) ou retornar de `Em Andamento` para `Pendente`, sempre atualizando `updated_at`.

- **Critério de Aceite 1 (Evolução de Status):**
  - **Dado** um chamado com status `Pendente`
  - **Quando** o usuário acionar a mudança de status para `Em Andamento` (ou `Concluído`)
  - **Então** o estado deve ser atualizado na persistência e refletido **imediatamente** na interface (badge do chamado, posição na ordenação e contadores de resumo) sem necessidade de recarregar a página.
- **Critério de Aceite 2 (Reabertura):**
  - **Dado** um chamado com status `Concluído`
  - **Quando** o usuário acionar a reabertura do chamado
  - **Então** o status deve voltar para `Pendente` (ou `Em Andamento`), `updated_at` deve ser atualizado, os contadores devem refletir a mudança e a edição do chamado volta a ficar habilitada.
- **Critério de Aceite 3 (Interação com Filtro Ativo):**
  - **Dado** que o filtro de status está ativo (ex.: apenas `Pendente`)
  - **Quando** o usuário alterar o status de um chamado listado para `Em Andamento`
  - **Então** o chamado sai da lista filtrada, os contadores globais são atualizados e um feedback claro informa que o chamado foi movido e ocultado pelo filtro ativo (com atalho para limpar o filtro).

---

### RF-004 — Organização do Fluxo (Filtros, Busca e Ordenação)
O sistema deve permitir filtrar chamados de forma combinada por:
- **Status:** Todos, `Pendente`, `Em Andamento`, `Concluído`
- **Prioridade:** Todas, `Crítica`, `Alta`, `Média`, `Baixa`
- **Categoria:** Todas, `Hardware`, `Software`, `Rede`, `Manutenção`, `Outros`
- **Busca por texto:** correspondência parcial case-insensitive em `titulo`, `solicitante` e `descricao`

E ordenar a fila por:
- **Prioridade (Mais urgente primeiro — padrão):** `Crítica` > `Alta` > `Média` > `Baixa` (desempate por `created_at` mais recente)
- **Data de Criação (Mais recentes primeiro)**
- **Data de Criação (Mais antigos primeiro)**

- **Critério de Aceite:**
  - **Dado** que há múltiplos chamados com diferentes status, categorias e prioridades
  - **Quando** o usuário aplicar filtros combinados (ex.: Status = `Pendente` e Prioridade = `Alta`) e escolher uma ordenação
  - **Então** apenas os chamados correspondentes devem ser exibidos na ordem selecionada, mantendo os filtros ativos visíveis (badges/chips) e oferecendo botão rápido para **Limpar filtros**.

---

### RF-005 — Edição e Exclusão de Chamados (Completude de CRUD)
O sistema deve permitir:
1. **Editar** os detalhes de um chamado (`solicitante`, `titulo`, `descricao`, `categoria`, `prioridade`) **somente quando o status for `Pendente` ou `Em Andamento`**. Chamados com status `Concluído` têm a edição bloqueada até serem reabertos.
2. **Excluir** qualquer chamado mediante **diálogo de confirmação explícito** contendo o título/identificação do chamado, prevenindo exclusões acidentais.

- **Critério de Aceite 1 (Edição Permitida):**
  - **Dado** um chamado com status `Pendente` ou `Em Andamento`
  - **Quando** o usuário editar os campos com dados válidos e salvar
  - **Então** o chamado é atualizado na persistência e na interface imediatamente, atualizando `updated_at` e exibindo confirmação visual.
- **Critério de Aceite 2 (Bloqueio de Edição em Concluído):**
  - **Dado** um chamado com status `Concluído`
  - **Quando** o usuário visualizar o chamado (ou tentar enviar um `PUT/PATCH` direto à API)
  - **Então** a interface mantém a ação de edição desabilitada com indicação clara ("Reabra o chamado para editar") e o backend rejeita tentativas de edição com HTTP `409 Conflict`.
- **Critério de Aceite 3 (Exclusão com Confirmação):**
  - **Dado** um chamado existente na lista
  - **Quando** o usuário clicar em excluir e confirmar no diálogo
  - **Então** o chamado deve ser removido da persistência e da interface, atualizando os contadores operacionais e exibindo confirmação visual. Se cancelar, nada é alterado.

---

## 3. Requisitos Não Funcionais (RNF)

- **RNF-001 (Clareza Operacional, Responsividade e Acessibilidade):** A interface deve permitir leitura rápida do estado da fila em menos de 5 segundos, adaptar-se a desktop e mobile, e oferecer navegação básica por teclado, foco visível e `aria-label` em controles de ação.
- **RNF-002 (Previsibilidade de Interação):** Toda ação de escrita (criar, mudar status, editar, excluir) deve indicar estado de carregamento (evitando submissões duplicadas), fornecer feedback visual claro (sucesso ou erro) e manter estado sincronizado entre backend e UI.
- **RNF-003 (Persistência Consistente):** Os dados são persistidos em banco SQLite no servidor local e não se perdem ao recarregar a página ou reiniciar a aplicação.
- **RNF-004 (Integridade e Segurança Básica):** Validação rigorosa no backend (fonte da verdade) e no frontend; consultas SQL parametrizadas (sem concatenação de strings) e renderização segura contra XSS.

---

## 4. Requisitos Inversos (RI — O que o sistema NUNCA pode fazer)

- **RI-001 (Sem Chamados Vazios ou Inválidos):** O sistema nunca deve persistir um chamado sem solicitante, sem título, sem descrição válida (ou apenas espaços em branco), ou com categoria/prioridade/status fora dos valores permitidos.
- **RI-002 (Sem Desaparecimento Silencioso):** Um chamado nunca pode sumir da tela após uma alteração de status sem que o usuário seja informado (quando ocultado por filtro ativo, deve haver aviso explícito).
- **RI-003 (Sem Atualização Parcial de UI):** O sistema nunca deve alterar o status, editar ou excluir um chamado na persistência sem atualizar simultaneamente o badge/card, a ordenação e os contadores operacionais do painel.
- **RI-004 (Sem Exclusão Acidental):** Um clique único nunca deve apagar um chamado definitivamente sem confirmação prévia em diálogo explícito.
- **RI-005 (Sem Edição de Chamado Concluído):** O sistema nunca deve permitir alterar os dados cadastrais de um chamado enquanto seu status for `Concluído` (nem pela UI nem por chamada direta à API).

---

## 5. Regras de Negócio e Validações (Referência de QA)

| Campo | Obrigatório | Regra / Limite | Mensagem de Erro Esperada |
| :--- | :---: | :--- | :--- |
| `solicitante` | Sim | 2 a 100 chars após `trim()` | "Informe o nome do solicitante (entre 2 e 100 caracteres)." |
| `titulo` | Sim | 3 a 120 chars após `trim()` | "Informe um título para o chamado (entre 3 e 120 caracteres)." |
| `descricao` | Sim | 5 a 2000 chars após `trim()` | "Descreva o problema (entre 5 e 2000 caracteres)." |
| `categoria` | Sim | Enum: `Hardware`, `Software`, `Rede`, `Manutenção`, `Outros` | "Selecione uma categoria válida." |
| `prioridade` | Sim | Enum: `Baixa`, `Média`, `Alta`, `Crítica` | "Selecione uma prioridade válida." |
| `status` | Automático na criação | Enum: `Pendente`, `Em Andamento`, `Concluído` | "Status inválido." |

### Notas da Auditoria Estática (Fase 1 — Modelo V)
- **Gaps originais resolvidos nesta versão:**
  1. `titulo` foi explicitamente incluído nas validações de RF-001 CA-2 e RI-001 (antes listado apenas no enunciado).
  2. Regra de edição em `Concluído` (RF-005) definida de forma determinística: bloqueada na UI e na API (`409 Conflict`), exigindo reabertura prévia (`RI-005`).
  3. Limites de tamanho de texto e desempate de ordenação por prioridade formalizados para permitir testes de Análise de Valor Limite (AVL).
  4. Diferenciação entre contadores globais e contagem filtrada formalizada em RF-002 para evitar ambiguidade visual.
