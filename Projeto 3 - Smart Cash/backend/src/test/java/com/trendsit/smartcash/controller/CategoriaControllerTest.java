package com.trendsit.smartcash.controller;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.trendsit.smartcash.domain.TipoMovimentacao;
import com.trendsit.smartcash.dto.CategoriaResponse;
import com.trendsit.smartcash.exception.GlobalExceptionHandler;
import com.trendsit.smartcash.service.CategoriaService;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(CategoriaController.class)
@Import(GlobalExceptionHandler.class)
class CategoriaControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private CategoriaService categoriaService;

    @Test
    void deveRetornar200ComListaDeCategorias() throws Exception {
        when(categoriaService.listar(TipoMovimentacao.SAIDA)).thenReturn(List.of(
                new CategoriaResponse(5L, "Alimentação", TipoMovimentacao.SAIDA),
                new CategoriaResponse(6L, "Moradia", TipoMovimentacao.SAIDA)));

        mockMvc.perform(get("/api/v1/categorias").param("tipo", "SAIDA"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].nome").value("Alimentação"))
                .andExpect(jsonPath("$[0].tipo").value("SAIDA"));
    }

    @Test
    void deveRetornar400ParaTipoInvalido() throws Exception {
        mockMvc.perform(get("/api/v1/categorias").param("tipo", "TRANSFERENCIA"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.title").value("Parâmetro com formato inválido"));
    }
}
