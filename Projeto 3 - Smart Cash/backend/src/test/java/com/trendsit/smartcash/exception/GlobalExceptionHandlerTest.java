package com.trendsit.smartcash.exception;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.trendsit.smartcash.domain.TipoMovimentacao;
import com.trendsit.smartcash.dto.MovimentacaoRequest;
import jakarta.validation.Valid;
import java.time.LocalDate;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

class GlobalExceptionHandlerTest {

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        this.mockMvc = MockMvcBuilders.standaloneSetup(new TestErrorController())
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void deveRetornar400ComErrosPorCampoQuandoDtoInvalido() throws Exception {
        String payloadInvalido = """
                {
                  "descricao": "   ",
                  "valor": 0,
                  "tipo": "SAIDA",
                  "categoriaId": -1,
                  "data": null
                }
                """;

        mockMvc.perform(post("/test-errors/validate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payloadInvalido))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.title").value("Dados de entrada inválidos"))
                .andExpect(jsonPath("$.errors.descricao").exists())
                .andExpect(jsonPath("$.errors.valor").exists())
                .andExpect(jsonPath("$.errors.categoriaId").exists())
                .andExpect(jsonPath("$.errors.data").exists());
    }

    @Test
    void deveRetornar400ParaJsonMalformadoOuEnumInvalido() throws Exception {
        String payloadEnumInvalido = """
                {
                  "descricao": "Teste",
                  "valor": 100.00,
                  "tipo": "TRANSFERENCIA",
                  "categoriaId": 1,
                  "data": "2026-12-15"
                }
                """;

        mockMvc.perform(post("/test-errors/validate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payloadEnumInvalido))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.title").value("Corpo da requisição inválido"));
    }

    @Test
    void deveRetornar400ParaParametroComTipoInvalido() throws Exception {
        mockMvc.perform(get("/test-errors/params")
                        .param("tipo", "INVALIDO")
                        .param("data", "2026-12-15"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.detail", containsString("tipo")));
    }

    @Test
    void deveRetornar400ParaPeriodoInvalido() throws Exception {
        mockMvc.perform(get("/test-errors/periodo"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.detail").value("A data inicial não pode ser posterior à data final."));
    }

    @Test
    void deveRetornar404ParaRecursoNaoEncontrado() throws Exception {
        mockMvc.perform(get("/test-errors/not-found"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.detail").value("Movimentação 99 não encontrada."));
    }

    @Test
    void deveRetornar422ParaViolacaoDeRegraDeNegocio() throws Exception {
        mockMvc.perform(get("/test-errors/business"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.status").value(422))
                .andExpect(jsonPath("$.detail").value("Categoria incompatível com o tipo da movimentação."));
    }

    @Test
    void deveRetornar409ParaConflitoDeIntegridade() throws Exception {
        mockMvc.perform(get("/test-errors/conflict"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.title").value("Conflito de integridade de dados"));
    }

    @Test
    void deveRetornar500SemVazarDetalhesInternos() throws Exception {
        mockMvc.perform(get("/test-errors/unexpected"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.status").value(500))
                .andExpect(jsonPath("$.detail", not(containsString("segredo-interno-sql"))));
    }

    @RestController
    @RequestMapping("/test-errors")
    static class TestErrorController {

        @PostMapping("/validate")
        String validate(@Valid @RequestBody MovimentacaoRequest request) {
            return "ok";
        }

        @GetMapping("/params")
        String params(@RequestParam TipoMovimentacao tipo, @RequestParam LocalDate data) {
            return tipo.name() + data;
        }

        @GetMapping("/periodo")
        String periodo() {
            throw new PeriodoInvalidoException("A data inicial não pode ser posterior à data final.");
        }

        @GetMapping("/not-found")
        String notFound() {
            throw new RecursoNaoEncontradoException("Movimentação 99 não encontrada.");
        }

        @GetMapping("/business")
        String business() {
            throw new RegraNegocioException("Categoria incompatível com o tipo da movimentação.");
        }

        @GetMapping("/conflict")
        String conflict() {
            throw new DataIntegrityViolationException("constraint violation");
        }

        @GetMapping("/unexpected")
        String unexpected() {
            throw new IllegalStateException("segredo-interno-sql");
        }
    }
}
