# Especificação de Requisitos — Smart Cash (Dashboard Financeiro Inteligente)

**Projeto:** Smart Cash — Residência TrendiIT 2026  
**Módulo / Change:** `smart-cash`  
**Versão da Spec:** 1.0 (MVP)  
**Status:** Aguardando aprovação humana (Parada Obrigatória #2)

---

## 1. Visão Geral e Objetivo de Negócio

O **Smart Cash** é uma aplicação web dinâmica full-stack para controle e visualização financeira pessoal. Seu objetivo é transformar lançamentos financeiros individuais em leitura rápida, visual e confiável, respondendo de forma imediata e sincronizada a 5 perguntas-chave do usuário:

1. **Quanto entrou?** (Total de receitas no período)
2. **Quanto saiu?** (Total de despesas no período)
3. **Em que categoria se gasta mais?** (Concentração de despesas por categoria)
4. **O saldo está melhorando ou piorando?** (Tendência comparativa em relação ao período anterior)
5. **Qual é o principal ponto de atenção?** (Diagnóstico objetivo de saúde do saldo e maior foco de gasto)

### Escopo do MVP (5 Frentes Obrigatórias)
1. Registro estruturado (CRUD completo) de movimentações financeiras com categorias normalizadas.
2. Processamento e cálculos financeiros consistentes com precisão monetária exata.
3. Visualização em formato de dashboard (cards de indicadores, gráficos e tabela filtrável/ordenável).
4. Atualização dinâmica integral com fonte única de verdade entre lista, cards e gráficos.
5. Refinamento de UX, validações, formatação em BRL (`R$ 1.234,56`), responsividade Mobile-First, acessibilidade básica, testes automatizados e preparação Docker.

---

## 2. Atores e Responsabilidades (Base para SRP)

Embora o MVP seja de uso pessoal sem autenticação ou múltiplos perfis (RBAC), o domínio identifica responsabilidades distintas para guiar a separação de serviços (Single Responsibility Principle):

| Ator / Papel Lógico | Responsabilidade no Domínio | Razão de Mudança |
| :--- | :--- | :--- |
| **Usuário Financeiro (Pessoal)** | Cadastra, consulta, filtra, edita e exclui movimentações financeiras; analisa o dashboard e toma decisões com base nos indicadores. | Regras de registro, validação e filtros de movimentações. |
| **Motor de Indicadores e Análise** | Consolida receitas, despesas, saldo líquido, distribuição por categoria, evolução mensal, tendência comparativa e ponto de atenção. | Fórmulas financeiras, regras de agregação e critérios de alerta. |
| **Catálogo de Categorias (Seed)** | Fornece a taxonomia padronizada de categorias por tipo (`ENTRADA` / `SAIDA`) para garantir integridade (3FN) e consistência nos gráficos. | Estrutura e taxonomia de classificação financeira. |
| **Operador de Ambiente (Dev/Docker)** | Executa a aplicação localmente (perfil `dev` com H2 em arquivo) ou em containers (perfil `prod` com PostgreSQL + Docker Compose). | Configuração de infraestrutura, perfis e variáveis de ambiente. |

---

## 3. Glossário de Domínio

- **Movimentação Financeira:** Registro individual de entrada ou saída de dinheiro contendo descrição, valor monetário positivo, tipo, categoria e data.
- **Tipo da Movimentação:** Enumeração fechada com dois valores válidos: `ENTRADA` (receita) ou `SAIDA` (despesa).
- **Categoria:** Classificação padronizada armazenada em entidade própria (3FN), vinculada a um único tipo (`ENTRADA` ou `SAIDA`).
- **Período Selecionado:** Intervalo temporal filtrado pelo usuário — por padrão, o mês/ano atual, podendo ser alterado via seletor rápido de mês/ano ou intervalo explícito `[dataInicio, dataFim]`.
- **Período Anterior de Comparação:** Intervalo imediatamente anterior ao período selecionado usado para calcular a tendência de saldo (para mês/ano `YYYY-MM`, corresponde ao mês calendário anterior; para intervalo customizado `[dataInicio, dataFim]` de `N` dias, corresponde aos `N` dias imediatamente anteriores).
- **Saldo Líquido:** Diferença exata `Total de Receitas - Total de Despesas` no período selecionado.
- **Tendência de Saldo:** Comparação do saldo líquido do período selecionado frente ao saldo líquido do período anterior, expressa em variação absoluta (R$), variação percentual (%) e classificação (`MELHORA`, `PIORA`, `ESTAVEL`, `SEM_BASE`).
- **Principal Ponto de Atenção:** Destaque determinístico que informa o estado crítico do saldo (negativo ou zerado com movimentação) e a categoria com maior participação percentual nas despesas do período.
- **Fonte Única de Verdade:** Propriedade pela qual qualquer criação, edição, exclusão ou alteração de filtro atualiza de forma sincronizada a lista de movimentações, os cards resumo, os gráficos e o ponto de atenção, sem estados parciais defasados.

---

## 4. Requisitos Funcionais (RF)

### RF-01 — Consultar Catálogo de Categorias Pré-definidas
O sistema deve disponibilizar a lista de categorias pré-definidas (carregadas via seed), permitindo filtrá-las por tipo (`ENTRADA` ou `SAIDA`) para uso no formulário de cadastro/edição e nos filtros do dashboard.

- **Cenário 1 (Caminho Feliz — Todas as categorias):**
  - **Dado** que o banco de dados foi inicializado com o seed padrão de categorias;
  - **Quando** o cliente solicitar a listagem de categorias sem filtro de tipo;
  - **Então** o sistema deve retornar status `200 OK` com todas as 11 categorias ordenadas alfabeticamente por tipo e nome, contendo `id`, `nome` e `tipo`.
- **Cenário 2 (Caminho Feliz — Filtro por tipo):**
  - **Dado** que existem categorias de `ENTRADA` e `SAIDA`;
  - **Quando** o cliente solicitar categorias com `tipo=SAIDA`;
  - **Então** o sistema deve retornar status `200 OK` contendo exclusivamente as 7 categorias do tipo `SAIDA`.
- **Cenário 3 (Erro — Tipo inválido):**
  - **Dado** uma requisição de listagem de categorias com `tipo=TRANSFERENCIA`;
  - **Quando** o servidor validar o parâmetro;
  - **Então** deve retornar status `400 Bad Request` em formato estruturado (`ProblemDetail`) informando que o tipo aceito é apenas `ENTRADA` ou `SAIDA`.

---

### RF-02 — Cadastrar Movimentação Financeira
O sistema deve permitir cadastrar uma nova movimentação financeira com os campos obrigatórios: `descricao`, `valor`, `tipo`, `categoriaId` e `data`.

- **Cenário 1 (Caminho Feliz — Cadastro válido):**
  - **Dado** que o usuário preenche `descricao="Supermercado Semanal"`, `valor=250.75`, `tipo="SAIDA"`, `categoriaId` correspondente a `"Alimentação"` (tipo `SAIDA`) e `data="2026-12-15"`;
  - **Quando** submeter o formulário;
  - **Então** a API deve persistir o registro, retornar `201 Created` com o DTO criado (incluindo `id` e dados da categoria), limpar o formulário na UI, exibir feedback visual de sucesso e sincronizar imediatamente lista, cards, gráficos e ponto de atenção.
- **Cenário 2 (Borda — Valor zero ou negativo):**
  - **Dado** que o usuário informa `valor=0` ou `valor=-50.00`;
  - **Quando** tentar cadastrar;
  - **Então** o front-end deve impedir/indicar erro de validação inline e a API deve rejeitar com `400 Bad Request` informando que o valor deve ser maior que zero.
- **Cenário 3 (Erro — Campos obrigatórios ausentes ou em branco):**
  - **Dado** que `descricao` está vazia ou contém apenas espaços (`"   "`), ou `data`, `tipo` ou `categoriaId` estão ausentes;
  - **Quando** enviar a requisição;
  - **Então** a API deve retornar `400 Bad Request` listando os campos inválidos sem persistir dados.
- **Cenário 4 (Borda — Incompatibilidade entre Tipo e Categoria):**
  - **Dado** que `tipo="ENTRADA"` e `categoriaId` pertence a `"Moradia"` (cujo tipo é `SAIDA`);
  - **Quando** enviar a requisição;
  - **Então** a API deve rejeitar com `422 Unprocessable Entity` (ou `400 Bad Request` padronizado no `design.md`) informando que a categoria selecionada não corresponde ao tipo da movimentação.
- **Cenário 5 (Erro — Categoria inexistente):**
  - **Dado** um `categoriaId` que não existe na tabela `categoria`;
  - **Quando** enviar a requisição;
  - **Então** a API deve retornar `404 Not Found` com mensagem clara.
- **Cenário 6 (Borda — Limite de precisão e tamanho):**
  - **Dado** `valor=100.999` (mais de 2 casas decimais) ou `valor=99999999999.99` (excede `DECIMAL(12,2)`) ou `descricao` com mais de 120 caracteres;
  - **Quando** enviar a requisição;
  - **Então** a API deve rejeitar com `400 Bad Request` indicando violação de formato/limite.

---

### RF-03 — Listar e Filtrar Movimentações Financeiras
O sistema deve listar movimentações com suporte a filtro por período (seletor rápido de mês/ano na UI e parâmetros `dataInicio`/`dataFim` na API), filtro opcional por `tipo` e `categoriaId`, ordenação e paginação.

- **Cenário 1 (Caminho Feliz — Filtro padrão pelo mês atual):**
  - **Dado** que o usuário acessa o dashboard;
  - **Quando** a tela inicial carregar;
  - **Então** o sistema deve aplicar por padrão o mês/ano corrente, exibindo na tabela (`DataTable`) as movimentações desse período ordenadas por data decrescente (e ID decrescente em caso de mesma data).
- **Cenário 2 (Caminho Feliz — Filtro por intervalo customizado, tipo e categoria):**
  - **Dado** movimentações cadastradas em diferentes datas, tipos e categorias;
  - **Quando** o usuário filtrar por `dataInicio=2026-11-01`, `dataFim=2026-11-30`, `tipo=SAIDA` e `categoriaId` de `"Alimentação"`;
  - **Então** a API deve retornar `200 OK` com apenas os registros que atendem simultaneamente a todos os critérios, com metadados de paginação.
- **Cenário 3 (Erro — Intervalo de datas invertido):**
  - **Dado** uma consulta com `dataInicio=2026-12-31` e `dataFim=2026-12-01`;
  - **Quando** a API validar os parâmetros;
  - **Então** deve retornar `400 Bad Request` informando que a data inicial não pode ser posterior à data final, e a UI deve exibir mensagem de erro clara sem quebrar o estado atual.
- **Cenário 4 (Borda — Período sem movimentações):**
  - **Dado** um período selecionado sem nenhum lançamento cadastrado;
  - **Quando** o filtro for aplicado;
  - **Então** a API deve retornar `200 OK` com lista vazia (`content: []`) e a UI deve exibir estado vazio amigável incentivando o primeiro lançamento.

---

### RF-04 — Editar Movimentação Financeira
O sistema deve permitir editar todos os campos editáveis (`descricao`, `valor`, `tipo`, `categoriaId`, `data`) de uma movimentação já cadastrada.

- **Cenário 1 (Caminho Feliz — Edição bem-sucedida):**
  - **Dado** uma movimentação existente com `id=10` e `valor=100.00`;
  - **Quando** o usuário clicar em editar, alterar `valor=150.00` e confirmar;
  - **Então** a API deve atualizar o registro, retornar `200 OK` com o DTO atualizado, fechar o modo de edição na UI, exibir confirmação visual e recalcular integralmente cards, gráficos, tendência e ponto de atenção.
- **Cenário 2 (Erro — ID inexistente):**
  - **Dado** uma tentativa de edição para `id=99999` inexistente;
  - **Quando** a requisição `PUT` chegar à API;
  - **Então** deve retornar `404 Not Found` sem alterar outros registros.
- **Cenário 3 (Erro — Edição violando regras de domínio):**
  - **Dado** que o usuário altera `tipo` de `SAIDA` para `ENTRADA` mantendo uma categoria de `SAIDA`, ou informa `valor <= 0`;
  - **Quando** tentar salvar;
  - **Então** o sistema deve bloquear a alteração (e na UI filtrar automaticamente as opções de categoria ao trocar o tipo) e a API deve retornar erro `400`/`422`, preservando os dados originais no banco.

---

### RF-05 — Excluir Movimentação Financeira com Confirmação Explícita
O sistema deve permitir excluir uma movimentação financeira exigindo confirmação explícita por modal/diálogo da biblioteca de UI antes de efetivar a exclusão.

- **Cenário 1 (Caminho Feliz — Exclusão confirmada):**
  - **Dado** uma movimentação exibida na tabela do dashboard;
  - **Quando** o usuário clicar em excluir e confirmar no diálogo modal do PrimeReact;
  - **Então** a API deve remover o registro e retornar `204 No Content`, a UI deve exibir feedback de sucesso e recarregar de forma sincronizada lista, cards, gráficos e ponto de atenção.
- **Cenário 2 (Fluxo Alternativo — Exclusão cancelada):**
  - **Dado** que o diálogo de confirmação está aberto;
  - **Quando** o usuário clicar em "Cancelar" ou fechar o modal;
  - **Então** nenhuma requisição `DELETE` deve ser disparada e o registro deve permanecer intacto.
- **Cenário 3 (Erro — ID inexistente):**
  - **Dado** uma requisição `DELETE` para um `id` já removido ou inexistente;
  - **Quando** a API processar a chamada;
  - **Então** deve retornar `404 Not Found` com `ProblemDetail` claro.

---

### RF-06 — Calcular Resumo Financeiro e Indicadores Principais
O sistema deve calcular e retornar o resumo consolidado do período selecionado: total de receitas, total de despesas, saldo líquido e quantidade de movimentações.

- **Cenário 1 (Caminho Feliz — Período com entradas e saídas):**
  - **Dado** no período selecionado: entradas de `R$ 5.000,00` e `R$ 850,50`, e saídas de `R$ 1.200,00` e `R$ 300,25`;
  - **Quando** o dashboard consultar o resumo do período;
  - **Então** a API deve retornar exatamente `totalReceitas=5850.50`, `totalDespesas=1500.25`, `saldoAtual=4350.25` e `totalMovimentacoes=4`.
- **Cenário 2 (Borda — Período sem movimentações):**
  - **Dado** nenhuma movimentação no período selecionado;
  - **Quando** o resumo for consultado;
  - **Então** a API deve retornar `totalReceitas=0.00`, `totalDespesas=0.00`, `saldoAtual=0.00` e `totalMovimentacoes=0` (nunca `null`).
- **Cenário 3 (Borda — Saldo negativo):**
  - **Dado** receitas de `R$ 1.000,00` e despesas de `R$ 1.450,80`;
  - **Quando** o resumo for consultado;
  - **Então** `saldoAtual` deve ser `-450.80` e exibido formatado em BRL (`-R$ 450,80`) com destaque visual de alerta negativo.

---

### RF-07 — Agrupar Despesas por Categoria e Apontar Maior Categoria de Gasto
O sistema deve totalizar as despesas (`SAIDA`) por categoria no período selecionado, calcular o percentual de participação de cada categoria e identificar a categoria de maior gasto.

- **Cenário 1 (Caminho Feliz — Múltiplas categorias de despesa):**
  - **Dado** despesas no período de `R$ 900,00` em `"Moradia"`, `R$ 600,00` em `"Alimentação"` e `R$ 500,00` em `"Transporte"` (total `R$ 2.000,00`);
  - **Quando** o resumo por categoria for calculado;
  - **Então** o retorno deve listar em ordem decrescente de valor: Moradia (`900.00`, `45.00%`), Alimentação (`600.00`, `30.00%`), Transporte (`500.00`, `25.00%`), indicando `"Moradia"` como a maior categoria de gasto.
- **Cenário 2 (Borda — Sem despesas no período):**
  - **Dado** um período com apenas receitas ou nenhuma movimentação;
  - **Quando** o agrupamento for calculado;
  - **Então** a lista de categorias de despesa deve vir vazia (`[]`), `maiorCategoriaDespesa` deve ser `null` e nenhum erro de divisão por zero deve ocorrer.
- **Cenário 3 (Borda — Empate no maior gasto):**
  - **Dado** duas categorias empatadas com o mesmo maior valor de despesa;
  - **Quando** o sistema determinar a maior categoria;
  - **Então** o desempate deve ser determinístico (ordem alfabética crescente do nome da categoria).

---

### RF-08 — Calcular Tendência de Saldo (Melhora ou Piora)
O sistema deve comparar o saldo líquido do período selecionado com o saldo líquido do período imediatamente anterior para responder se o saldo está melhorando ou piorando.

- **Cenário 1 (Caminho Feliz — Melhora de saldo):**
  - **Dado** saldo anterior de `R$ 1.000,00` e saldo atual de `R$ 1.500,00`;
  - **Quando** a tendência for calculada;
  - **Então** o sistema deve retornar `status="MELHORA"`, `variacaoAbsoluta=500.00` e `variacaoPercentual=50.00`.
- **Cenário 2 (Caminho Feliz — Piora de saldo):**
  - **Dado** saldo anterior de `R$ 1.000,00` e saldo atual de `R$ 600,00`;
  - **Quando** a tendência for calculada;
  - **Então** o sistema deve retornar `status="PIORA"`, `variacaoAbsoluta=-400.00` e `variacaoPercentual=-40.00`.
- **Cenário 3 (Borda — Sem registros no período anterior):**
  - **Dado** que não existe nenhuma movimentação no período imediatamente anterior;
  - **Quando** a tendência for calculada;
  - **Então** o sistema deve retornar `status="SEM_BASE"`, `variacaoAbsoluta=null`, `variacaoPercentual=null` e a UI deve exibir *"Sem base de comparação no período anterior"*, sem erro de divisão por zero.
- **Cenário 4 (Borda — Período anterior com movimentações mas saldo líquido igual a `0.00`):**
  - **Dado** que há movimentações no período anterior com saldo líquido `0.00` e o período atual possui saldo `300.00`;
  - **Quando** a tendência for calculada;
  - **Então** `status="MELHORA"`, `variacaoAbsoluta=300.00` e `variacaoPercentual=null` (evitando divisão por zero), exibindo na UI apenas a variação em reais (`+R$ 300,00`).
- **Cenário 5 (Borda — Saldo anterior negativo melhorando para positivo ou menos negativo):**
  - **Dado** saldo anterior de `-R$ 500,00` e saldo atual de `-R$ 200,00`;
  - **Quando** a tendência for calculada;
  - **Então** `variacaoAbsoluta=+300.00`, `status="MELHORA"` e o cálculo percentual deve usar explicitamente o valor absoluto `|saldoAnterior|` no denominador (`(variacaoAbsoluta / |saldoAnterior|) * 100 = +60.00%`, com `BigDecimal`, `scale = 2` e `RoundingMode.HALF_UP`), garantindo que a redução de um déficit seja exibida como melhora sem inversão de sinal.

---

### RF-09 — Identificar e Destacar o Principal Ponto de Atenção
O sistema deve gerar um diagnóstico determinístico destacando o principal ponto de atenção financeiro do período selecionado.

- **Cenário 1 (Alerta Crítico — Saldo negativo):**
  - **Dado** que `totalDespesas > totalReceitas` no período selecionado;
  - **Quando** o ponto de atenção for avaliado;
  - **Então** o nível deve ser `CRITICO`, informando que as despesas superaram as receitas (com o valor do déficit em BRL) e citando também a categoria de maior gasto, se houver.
- **Cenário 2 (Alerta de Atenção — Saldo zerado com movimentação):**
  - **Dado** que `totalDespesas == totalReceitas` e `totalDespesas > 0`;
  - **Quando** o ponto de atenção for avaliado;
  - **Então** o nível deve ser `ATENCAO`, informando que toda a receita do período foi consumida pelas despesas (saldo zerado) e citando a categoria de maior gasto.
- **Cenário 3 (Informativo — Saldo positivo com despesas):**
  - **Dado** que `totalReceitas > totalDespesas` e `totalDespesas > 0`, com `"Moradia"` representando `45%` das despesas;
  - **Quando** o ponto de atenção for avaliado;
  - **Então** o nível deve ser `INFO` (ou `ATENCAO` se uma única categoria concentrar ≥ 50% das despesas), exibindo mensagem clara como *"Moradia concentra 45,0% das despesas do período"*.
- **Cenário 4 (Estado Neutro — Sem despesas no período):**
  - **Dado** que `totalDespesas == 0`;
  - **Quando** o ponto de atenção for avaliado;
  - **Então** o nível deve ser `NEUTRO`, exibindo mensagem informativa neutra (*"Nenhuma despesa registrada no período selecionado"*).

---

### RF-10 — Visualização em Dashboard, Gráficos e Sincronização Integral
O dashboard deve integrar formulário de cadastro/edição, filtros de período/tipo/categoria, cards resumo (Receitas, Despesas, Saldo + Tendência, Ponto de Atenção), gráficos e tabela `DataTable`, mantendo sincronização total a cada mutação ou filtro.

- **Cenário 1 (Caminho Feliz — Visualização dos gráficos obrigatórios):**
  - **Dado** movimentações cadastradas no período selecionado e em meses recentes (até os últimos 6 meses);
  - **Quando** o dashboard renderizar;
  - **Então** devem ser exibidos: (1) **Gráfico de Rosca (Donut)** com distribuição de despesas por categoria e (2) **Gráfico de Barras** comparando Entradas vs. Saídas (período selecionado e evolução dos últimos meses).
- **Cenário 2 (Caminho Feliz — Sincronização após CRUD ou mudança de filtro):**
  - **Dado** que o usuário cria, edita, exclui uma movimentação ou altera o filtro de período;
  - **Quando** a operação concluir;
  - **Então** o front-end deve disparar chamadas coordenadas via `Promise.all` (movimentações + resumo/gráficos) com `AbortController` para cancelar requisições anteriores em voo, atualizando todos os blocos da tela de forma sincronizada.
- **Cenário 3 (Fluxo de Exceção — Erro de comunicação com a API):**
  - **Dado** que o back-end está indisponível ou retorna erro `500`/`400`;
  - **Quando** o front-end processar a falha;
  - **Então** o estado `loading` deve ser encerrado em `finally`, exibindo feedback de erro amigável via componente da UI (sem quebrar a renderização e sem `alert()`).

---

## 5. Requisitos Não Funcionais (RNF)

| ID | Categoria | Especificação Verificável |
| :--- | :--- | :--- |
| **RNF-01** | **Precisão Monetária** | Todos os cálculos financeiros no back-end devem usar `java.math.BigDecimal` com `RoundingMode.HALF_UP` e escala 2 para valores monetários. No banco de dados, colunas monetárias devem usar `DECIMAL(12,2)`. Na interface, valores devem ser formatados via `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`. |
| **RNF-02** | **Modelagem Relacional (3FN)** | Banco de dados normalizado até 3FN (`categoria` e `movimentacao`), com migrations versionadas (Flyway) separando estritamente DDL de DML (seed), constraints nomeadas (`NOT NULL`, `CHECK (valor > 0)`, `FK` com tipos idênticos à `PK`) e SQL compatível com PostgreSQL e H2 (modo PostgreSQL). |
| **RNF-03** | **Arquitetura e Contrato REST** | API REST sem verbos de ação nas URLs, status HTTP semânticos (`200`, `201`, `204`, `400`, `404`, `422`), DTOs/Records imutáveis, Bean Validation (`jakarta.validation`), `@RestControllerAdvice` com `ProblemDetail` (RFC 7807) e proteção contra N+1 (ex.: `@EntityGraph` / `JOIN FETCH`). |
| **RNF-04** | **Padrões Front-end** | React 19.2 + JavaScript + Vite + **PrimeReact** (biblioteca única de UI) + **Chart.js** + **Axios** isolado em `src/services/http/` com `baseURL` via `.env`. Componentes em `PascalCase`, `<StrictMode>`, `useState` funcional, `key={item.id}`, formulários controlados, `Promise.all`, `AbortController` e 3 estados de UI (`loading`, `sucesso`, `erro`). |
| **RNF-05** | **Responsividade e Acessibilidade** | Layout Mobile-First (Flexbox/Grid/media queries) legível de 360px até desktop; uso de `<label htmlFor>`, `alt` em imagens, botões com `aria-label` quando icon-only, contraste adequado e navegação básica por teclado. |
| **RNF-06** | **Portabilidade e Docker** | Perfis Spring Boot isolados: `dev` (H2 em arquivo com Flyway) e `prod` (PostgreSQL via variáveis de ambiente). `Dockerfile` multi-stage com usuário não-root para `backend` e `frontend`, `.dockerignore` e `docker-compose.yml` com `healthcheck` e ordem de inicialização. |
| **RNF-07** | **Qualidade e Testes** | Pirâmide de testes automatizados: back-end com JUnit 5 + Mockito (unidade), `@WebMvcTest`/`MockMvc` (contrato REST) e `@DataJpaTest` (constraints e queries reais); front-end validado com `npm run build` e lint sem erros nem warnings de `key`. |
| **RNF-08** | **Segurança Básica** | Sem segredos hardcoded (uso de `.env` / `.env.example`), consultas parametrizadas (zero concatenação de SQL/JPQL), CORS configurado explicitamente por variável de ambiente e prevenção de XSS (zero `innerHTML` dinâmico). |
| **RNF-09** | **Entrega e Versionamento Git** | Repositório Git próprio dentro de `Projeto 3 - Smart Cash/`, histórico com no mínimo 5 commits semânticos progressivos por camada e `README.md` fiel ao código implementado. |

---

## 6. Requisitos Inversos (RI — Estados e Ações Proibidas)

O sistema **NUNCA** pode permitir:

- **RI-01:** Persistir movimentação com `valor <= 0`, `valor` nulo, `descricao` vazia/apenas espaços, `data` nula ou `tipo` inválido.
- **RI-02:** Usar `double` ou `float` em qualquer campo, DTO ou cálculo monetário no back-end.
- **RI-03:** Associar uma movimentação a uma categoria cujo `tipo` (`ENTRADA`/`SAIDA`) seja diferente do `tipo` da movimentação.
- **RI-04:** Aceitar filtro de período com `dataInicio > dataFim` sem retornar `400 Bad Request`.
- **RI-05:** Exibir cards resumo, gráficos ou ponto de atenção desatualizados em relação à lista de movimentações após qualquer criação, edição, exclusão ou mudança de filtro.
- **RI-06:** Lançar exceção de divisão por zero (`ArithmeticException` ou `NaN`/`Infinity` no front-end) quando não houver despesas ou quando o período anterior tiver saldo `0.00` ou zero movimentações.
- **RI-07:** Utilizar `alert()`, `confirm()`, `prompt()`, `var`, `==`, `eval()`, `innerHTML` com dados dinâmicos, `CancelToken` ou `axios.all` no front-end.
- **RI-08:** Expor entidades JPA diretamente nos endpoints REST ou misturar múltiplas bibliotecas de UI (ex.: PrimeReact + MUI/Bootstrap).

---

## 7. Regras de Negócio (RN)

- **RN-01 (Precisão e Arredondamento):** Valores monetários possuem no máximo 10 dígitos inteiros e 2 decimais (`DECIMAL(12,2)`). Percentuais são arredondados para 2 casas decimais com `RoundingMode.HALF_UP`.
- **RN-02 (Catálogo Seed de Categorias):** O seed inicial contém exatamente 11 categorias imutáveis no MVP:
  - `ENTRADA` (4): `Salário`, `Freelance`, `Rendimentos`, `Outros (Entrada)`.
  - `SAIDA` (7): `Alimentação`, `Moradia`, `Transporte`, `Saúde`, `Lazer`, `Educação`, `Outros (Saída)`.
- **RN-03 (Consistência Tipo × Categoria):** Uma movimentação de tipo `ENTRADA` só pode referenciar categoria de tipo `ENTRADA`; uma de tipo `SAIDA` só pode referenciar categoria de tipo `SAIDA`. Essa validação deve ser executada obrigatoriamente tanto na criação (`POST`) quanto na edição (`PUT`), retornando erro `422 Unprocessable Entity` padronizado (`ProblemDetail`) em caso de divergência.
- **RN-04 (Fórmula do Saldo):** `saldoAtual = totalReceitas - totalDespesas` para o intervalo `[dataInicio, dataFim]` selecionado.
- **RN-05 (Período de Comparação da Tendência):**
  - Quando o filtro corresponder a um mês calendário fechado (1º ao último dia do mês), o período anterior é o mês calendário imediatamente anterior (1º ao último dia do mês anterior).
  - Quando for um intervalo customizado `[dataInicio, dataFim]` de `D` dias inclusivos, o período anterior é `[dataInicio - D dias, dataInicio - 1 dia]`.
- **RN-06 (Fórmula da Tendência de Saldo):**
  - Se `totalMovimentacoesPeriodoAnterior == 0`: `status = SEM_BASE`, `variacaoAbsoluta = null`, `variacaoPercentual = null`.
  - Caso contrário: `variacaoAbsoluta = saldoAtual - saldoAnterior`.
    - Se `variacaoAbsoluta > 0` → `MELHORA`; se `< 0` → `PIORA`; se `== 0` → `ESTAVEL`.
    - Se `saldoAnterior != 0`: `variacaoPercentual = (variacaoAbsoluta / |saldoAnterior|) * 100` (escala 2, `HALF_UP`). Se `saldoAnterior == 0`: `variacaoPercentual = null`.
- **RN-07 (Prioridade do Ponto de Atenção):**
  1. Se `totalDespesas > totalReceitas` → `CRITICO` (saldo negativo + maior categoria de gasto).
  2. Senão, se `totalDespesas == totalReceitas` e `totalDespesas > 0` → `ATENCAO` (saldo zerado com movimentação + maior categoria de gasto).
  3. Senão, se `totalDespesas > 0` → destaca a maior categoria de gasto (`ATENCAO` se participação `>= 50%`, `INFO` se `< 50%`).
  4. Senão (`totalDespesas == 0`) → `NEUTRO`.
- **RN-08 (Série de Evolução no Gráfico de Barras):** O gráfico de barras de Entradas vs. Saídas exibe a evolução mensal dos últimos 6 meses encerrando no mês de `dataFim` do período selecionado, aplicando **zero-fill** (meses sem lançamentos retornam `0.00` para entradas e saídas, mantendo o eixo temporal contínuo).
- **RN-09 (Data e Fuso Horário):** A data da movimentação é tratada como data civil (`LocalDate`, formato ISO `YYYY-MM-DD`), evitando deslocamentos de dia por conversão de fuso horário UTC.

---

## 8. Fora de Escopo (MVP)

Ficam explicitamente **excluídos** desta entrega:
- Autenticação, autorização, JWT, login/cadastro de usuários e controle de acesso por perfis (RBAC).
- Sistema bancário, ERP financeiro, múltiplas contas bancárias, carteiras ou transferências entre contas.
- CRUD dinâmico de categorias pelo usuário (backlog V2).
- Conciliação bancária, importação de OFX/CSV, faturas de cartão de crédito ou recorrência automática de lançamentos.
- Deploy público obrigatório em nuvem (backlog opcional).

---

## 9. Premissas e Dependências de Ambiente

1. **Estrutura de Diretórios:** Todo o projeto residirá em `c:\Users\User\OneDrive\Desktop\Projetos Trends IT 2026\Projeto 3 - Smart Cash\` com repositório Git próprio (`backend/`, `frontend/`, `openspec/changes/smart-cash/`, `AGENTS.md`, `docker-compose.yml`).
2. **Preservação de Arquivo Existente:** O arquivo vazio `Projeto 3 - Smart Cash dashboard inteligente` na raiz do workspace não será modificado nem removido automaticamente.
3. **Java / Maven:** O ambiente atual possui **Temurin 25 LTS (`25.0.5.1`)** e **Maven** no `PATH`. A compatibilidade de Spring Boot, Mockito/ByteBuddy, plugins Maven e a decisão de dispensar Lombok em favor de Java Records e construtores explícitos ficam documentadas no `design.md`.
4. **Node.js / npm e Docker:** **`node` (`v26.15.1`) e `npm` (`11.21.3`) já estão instalados** no ambiente local. Apenas o **Docker** segue pendente de instalação para execução dos containers (não bloqueia o desenvolvimento local com perfil `dev` em H2 nem os testes automatizados).
