package com.trendsit.smartcash;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.trendsit.smartcash.domain.Categoria;
import com.trendsit.smartcash.repository.CategoriaRepository;
import com.trendsit.smartcash.repository.MovimentacaoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SmartCashIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private CategoriaRepository categoriaRepository;

    @Autowired
    private MovimentacaoRepository movimentacaoRepository;

    @BeforeEach
    void limparMovimentacoesMantendoSeedCategorias() {
        movimentacaoRepository.deleteAll();
    }

    @Test
    void deveListarOnzeCategoriasSeedEFiltrarPorTipo() throws Exception {
        mockMvc.perform(get("/api/v1/categorias"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(11));

        mockMvc.perform(get("/api/v1/categorias").param("tipo", "ENTRADA"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(4));

        mockMvc.perform(get("/api/v1/categorias").param("tipo", "SAIDA"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(7));

        mockMvc.perform(get("/api/v1/categorias").param("tipo", "TRANSFERENCIA"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void deveExecutarCicloCompletoCrudDeMovimentacoesComPersistenciaReal() throws Exception {
        Long alimentacaoId = buscarCategoriaId("Alimentação");
        Long transporteId = buscarCategoriaId("Transporte");

        String createPayload = """
                {
                  "descricao": "Supermercado do Mês",
                  "valor": 420.50,
                  "tipo": "SAIDA",
                  "categoriaId": %d,
                  "data": "2026-12-10"
                }
                """.formatted(alimentacaoId);

        MvcResult createdResult = mockMvc.perform(post("/api/v1/movimentacoes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createPayload))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.descricao").value("Supermercado do Mês"))
                .andExpect(jsonPath("$.valor").value(420.50))
                .andExpect(jsonPath("$.categoria.nome").value("Alimentação"))
                .andReturn();

        JsonNode createdJson = objectMapper.readTree(createdResult.getResponse().getContentAsString());
        Long id = createdJson.get("id").asLong();
        assertThat(id).isPositive();

        mockMvc.perform(get("/api/v1/movimentacoes/{id}", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.categoria.id").value(alimentacaoId));

        mockMvc.perform(get("/api/v1/movimentacoes")
                        .param("dataInicio", "2026-12-01")
                        .param("dataFim", "2026-12-31")
                        .param("tipo", "SAIDA")
                        .param("categoriaId", String.valueOf(alimentacaoId))
                        .param("page", "0")
                        .param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(id));

        String updatePayload = """
                {
                  "descricao": "Combustível Atualizado",
                  "valor": 180.00,
                  "tipo": "SAIDA",
                  "categoriaId": %d,
                  "data": "2026-12-12"
                }
                """.formatted(transporteId);

        mockMvc.perform(put("/api/v1/movimentacoes/{id}", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updatePayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.descricao").value("Combustível Atualizado"))
                .andExpect(jsonPath("$.valor").value(180.00))
                .andExpect(jsonPath("$.categoria.nome").value("Transporte"));

        mockMvc.perform(delete("/api/v1/movimentacoes/{id}", id))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/v1/movimentacoes/{id}", id))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void deveCalcularDashboardResumoPontaAPontaComTendenciaEZeroFillDeSeisMeses() throws Exception {
        Long salarioId = buscarCategoriaId("Salário");
        Long moradiaId = buscarCategoriaId("Moradia");
        Long alimentacaoId = buscarCategoriaId("Alimentação");

        // Novembro/2026: saldo anterior = 4000 - 1500 = 2500.00
        criarViaApi("Salário Novembro", "4000.00", "ENTRADA", salarioId, "2026-11-05");
        criarViaApi("Aluguel Novembro", "1500.00", "SAIDA", moradiaId, "2026-11-10");

        // Dezembro/2026: receitas = 5000, despesas = 2000 (Moradia 1200 = 60%, Alimentação 800 = 40%), saldo = 3000.00
        // Tendência: (3000 - 2500) = +500.00 (+20.00%, MELHORA)
        // Ponto de atenção: ATENCAO (Moradia >= 50%)
        criarViaApi("Salário Dezembro", "5000.00", "ENTRADA", salarioId, "2026-12-05");
        criarViaApi("Aluguel Dezembro", "1200.00", "SAIDA", moradiaId, "2026-12-10");
        criarViaApi("Supermercado Dezembro", "800.00", "SAIDA", alimentacaoId, "2026-12-15");

        mockMvc.perform(get("/api/v1/dashboard/resumo")
                        .param("dataInicio", "2026-12-01")
                        .param("dataFim", "2026-12-31"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalReceitas").value(5000.00))
                .andExpect(jsonPath("$.totalDespesas").value(2000.00))
                .andExpect(jsonPath("$.saldoAtual").value(3000.00))
                .andExpect(jsonPath("$.totalMovimentacoes").value(3))
                .andExpect(jsonPath("$.despesasPorCategoria.length()").value(2))
                .andExpect(jsonPath("$.maiorCategoriaDespesa.categoriaNome").value("Moradia"))
                .andExpect(jsonPath("$.maiorCategoriaDespesa.percentual").value(60.00))
                .andExpect(jsonPath("$.tendenciaSaldo.status").value("MELHORA"))
                .andExpect(jsonPath("$.tendenciaSaldo.variacaoAbsoluta").value(500.00))
                .andExpect(jsonPath("$.tendenciaSaldo.variacaoPercentual").value(20.00))
                .andExpect(jsonPath("$.pontoAtencao.nivel").value("ATENCAO"))
                .andExpect(jsonPath("$.evolucaoMensal.length()").value(6))
                .andExpect(jsonPath("$.evolucaoMensal[0].mes").value("2026-07"))
                .andExpect(jsonPath("$.evolucaoMensal[0].totalReceitas").value(0.00))
                .andExpect(jsonPath("$.evolucaoMensal[0].totalDespesas").value(0.00))
                .andExpect(jsonPath("$.evolucaoMensal[4].mes").value("2026-11"))
                .andExpect(jsonPath("$.evolucaoMensal[4].totalReceitas").value(4000.00))
                .andExpect(jsonPath("$.evolucaoMensal[5].mes").value("2026-12"))
                .andExpect(jsonPath("$.evolucaoMensal[5].totalDespesas").value(2000.00));
    }

    @Test
    void deveRetornarProblemDetailPontaAPontaParaErros400_404_E_422() throws Exception {
        Long salarioEntradaId = buscarCategoriaId("Salário");
        Long alimentacaoSaidaId = buscarCategoriaId("Alimentação");

        // 400 - Payload inválido (valor = 0 e descrição em branco)
        String payloadInvalido = """
                {
                  "descricao": "   ",
                  "valor": 0.00,
                  "tipo": "SAIDA",
                  "categoriaId": %d,
                  "data": "2026-12-10"
                }
                """.formatted(alimentacaoSaidaId);

        mockMvc.perform(post("/api/v1/movimentacoes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payloadInvalido))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.errors.descricao").exists())
                .andExpect(jsonPath("$.errors.valor").exists());

        // 400 - Período invertido (dataInicio > dataFim)
        mockMvc.perform(get("/api/v1/dashboard/resumo")
                        .param("dataInicio", "2026-12-31")
                        .param("dataFim", "2026-12-01"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        // 404 - Categoria inexistente no POST
        String payloadCategoriaInexistente = """
                {
                  "descricao": "Compra",
                  "valor": 50.00,
                  "tipo": "SAIDA",
                  "categoriaId": 99999,
                  "data": "2026-12-10"
                }
                """;
        mockMvc.perform(post("/api/v1/movimentacoes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payloadCategoriaInexistente))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));

        // 422 - Incompatibilidade tipo × categoria no POST
        String payloadIncompativelPost = """
                {
                  "descricao": "Divergência POST",
                  "valor": 100.00,
                  "tipo": "SAIDA",
                  "categoriaId": %d,
                  "data": "2026-12-10"
                }
                """.formatted(salarioEntradaId);
        mockMvc.perform(post("/api/v1/movimentacoes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payloadIncompativelPost))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.status").value(422));

        // 422 - Incompatibilidade tipo × categoria no PUT
        Long criadaId = criarViaApi("Mercado válido", "100.00", "SAIDA", alimentacaoSaidaId, "2026-12-10");
        String payloadIncompativelPut = """
                {
                  "descricao": "Divergência PUT",
                  "valor": 100.00,
                  "tipo": "ENTRADA",
                  "categoriaId": %d,
                  "data": "2026-12-10"
                }
                """.formatted(alimentacaoSaidaId);
        mockMvc.perform(put("/api/v1/movimentacoes/{id}", criadaId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payloadIncompativelPut))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.status").value(422));
    }

    private Long criarViaApi(String descricao, String valor, String tipo, Long categoriaId, String data)
            throws Exception {
        String payload = """
                {
                  "descricao": "%s",
                  "valor": %s,
                  "tipo": "%s",
                  "categoriaId": %d,
                  "data": "%s"
                }
                """.formatted(descricao, valor, tipo, categoriaId, data);

        MvcResult result = mockMvc.perform(post("/api/v1/movimentacoes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("id").asLong();
    }

    private Long buscarCategoriaId(String nome) {
        return categoriaRepository.findAllByOrderByTipoAscNomeAsc().stream()
                .filter(c -> c.getNome().equals(nome))
                .findFirst()
                .map(Categoria::getId)
                .orElseThrow();
    }
}
