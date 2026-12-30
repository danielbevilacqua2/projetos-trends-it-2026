package com.trendsit.smartcash.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.trendsit.smartcash.domain.TipoMovimentacao;
import com.trendsit.smartcash.dto.CategoriaResponse;
import com.trendsit.smartcash.dto.MovimentacaoRequest;
import com.trendsit.smartcash.dto.MovimentacaoResponse;
import com.trendsit.smartcash.exception.GlobalExceptionHandler;
import com.trendsit.smartcash.exception.PeriodoInvalidoException;
import com.trendsit.smartcash.exception.RecursoNaoEncontradoException;
import com.trendsit.smartcash.exception.RegraNegocioException;
import com.trendsit.smartcash.service.MovimentacaoService;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(MovimentacaoController.class)
@Import(GlobalExceptionHandler.class)
class MovimentacaoControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private MovimentacaoService movimentacaoService;

    @Test
    void deveCriarMovimentacaoERetornar201ComLocation() throws Exception {
        MovimentacaoResponse criada = new MovimentacaoResponse(
                10L,
                "Supermercado",
                new BigDecimal("250.75"),
                TipoMovimentacao.SAIDA,
                LocalDate.of(2026, 12, 15),
                new CategoriaResponse(5L, "Alimentação", TipoMovimentacao.SAIDA));
        when(movimentacaoService.criar(any(MovimentacaoRequest.class))).thenReturn(criada);

        String payload = """
                {
                  "descricao": "Supermercado",
                  "valor": 250.75,
                  "tipo": "SAIDA",
                  "categoriaId": 5,
                  "data": "2026-12-15"
                }
                """;

        mockMvc.perform(post("/api/v1/movimentacoes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "http://localhost/api/v1/movimentacoes/10"))
                .andExpect(jsonPath("$.id").value(10))
                .andExpect(jsonPath("$.valor").value(250.75))
                .andExpect(jsonPath("$.categoria.nome").value("Alimentação"));
    }

    @Test
    void deveRetornar400ComProblemDetailQuandoPayloadInvalido() throws Exception {
        String payloadInvalido = """
                {
                  "descricao": "",
                  "valor": 0,
                  "tipo": "SAIDA",
                  "categoriaId": 5,
                  "data": "2026-12-15"
                }
                """;

        mockMvc.perform(post("/api/v1/movimentacoes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payloadInvalido))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.errors.descricao").exists())
                .andExpect(jsonPath("$.errors.valor").exists());
    }

    @Test
    void deveRetornar422QuandoTipoIncompativelComCategoria() throws Exception {
        when(movimentacaoService.criar(any(MovimentacaoRequest.class)))
                .thenThrow(new RegraNegocioException("Categoria incompatível com o tipo da movimentação."));

        String payload = """
                {
                  "descricao": "Bônus",
                  "valor": 500.00,
                  "tipo": "ENTRADA",
                  "categoriaId": 5,
                  "data": "2026-12-15"
                }
                """;

        mockMvc.perform(post("/api/v1/movimentacoes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.status").value(422))
                .andExpect(jsonPath("$.title").value("Violação de regra de negócio"));
    }

    @Test
    void deveAtualizarMovimentacaoERetornar200() throws Exception {
        MovimentacaoResponse atualizada = new MovimentacaoResponse(
                10L,
                "Mercado Atualizado",
                new BigDecimal("300.00"),
                TipoMovimentacao.SAIDA,
                LocalDate.of(2026, 12, 16),
                new CategoriaResponse(5L, "Alimentação", TipoMovimentacao.SAIDA));
        when(movimentacaoService.atualizar(eq(10L), any(MovimentacaoRequest.class))).thenReturn(atualizada);

        String payload = """
                {
                  "descricao": "Mercado Atualizado",
                  "valor": 300.00,
                  "tipo": "SAIDA",
                  "categoriaId": 5,
                  "data": "2026-12-16"
                }
                """;

        mockMvc.perform(put("/api/v1/movimentacoes/10")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.descricao").value("Mercado Atualizado"))
                .andExpect(jsonPath("$.valor").value(300.00));
    }

    @Test
    void deveExcluirMovimentacaoERetornar204() throws Exception {
        doNothing().when(movimentacaoService).excluir(10L);

        mockMvc.perform(delete("/api/v1/movimentacoes/10"))
                .andExpect(status().isNoContent());
    }

    @Test
    void deveRetornar404AoExcluirIdInexistente() throws Exception {
        doThrow(new RecursoNaoEncontradoException("Movimentação 999 não encontrada."))
                .when(movimentacaoService).excluir(999L);

        mockMvc.perform(delete("/api/v1/movimentacoes/999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void deveListarMovimentacoesERetornar200() throws Exception {
        MovimentacaoResponse item = new MovimentacaoResponse(
                1L,
                "Salário",
                new BigDecimal("5000.00"),
                TipoMovimentacao.ENTRADA,
                LocalDate.of(2026, 12, 5),
                new CategoriaResponse(1L, "Salário", TipoMovimentacao.ENTRADA));
        when(movimentacaoService.listar(any(), any(), any(), any(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(item)));

        mockMvc.perform(get("/api/v1/movimentacoes")
                        .param("dataInicio", "2026-12-01")
                        .param("dataFim", "2026-12-31"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.content[0].descricao").value("Salário"));
    }

    @Test
    void deveRetornar400QuandoDatasForemInvertidas() throws Exception {
        when(movimentacaoService.listar(any(), any(), any(), any(), any(Pageable.class)))
                .thenThrow(new PeriodoInvalidoException("A data inicial não pode ser posterior à data final."));

        mockMvc.perform(get("/api/v1/movimentacoes")
                        .param("dataInicio", "2026-12-31")
                        .param("dataFim", "2026-12-01"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.title").value("Período inválido"));
    }
}
