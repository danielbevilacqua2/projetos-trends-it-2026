package com.trendsit.smartcash.controller;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.trendsit.smartcash.dto.DashboardResumoResponse;
import com.trendsit.smartcash.dto.DespesaCategoriaResponse;
import com.trendsit.smartcash.dto.EvolucaoMensalItemResponse;
import com.trendsit.smartcash.dto.NivelPontoAtencao;
import com.trendsit.smartcash.dto.PeriodoResponse;
import com.trendsit.smartcash.dto.PontoAtencaoResponse;
import com.trendsit.smartcash.dto.StatusTendenciaSaldo;
import com.trendsit.smartcash.dto.TendenciaSaldoResponse;
import com.trendsit.smartcash.exception.GlobalExceptionHandler;
import com.trendsit.smartcash.exception.PeriodoInvalidoException;
import com.trendsit.smartcash.service.DashboardResumoService;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(DashboardController.class)
@Import(GlobalExceptionHandler.class)
class DashboardControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private DashboardResumoService dashboardResumoService;

    @Test
    void deveRetornar200ComContratoCompletoDoDashboard() throws Exception {
        DespesaCategoriaResponse moradia = new DespesaCategoriaResponse(
                6L, "Moradia", new BigDecimal("900.00"), new BigDecimal("45.00"));

        DashboardResumoResponse response = new DashboardResumoResponse(
                new PeriodoResponse(LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31)),
                new BigDecimal("5000.00"),
                new BigDecimal("2000.00"),
                new BigDecimal("3000.00"),
                5L,
                List.of(moradia),
                moradia,
                new TendenciaSaldoResponse(
                        StatusTendenciaSaldo.MELHORA,
                        new BigDecimal("2000.00"),
                        new BigDecimal("1000.00"),
                        new BigDecimal("50.00"),
                        "Saldo melhorou em relação ao período anterior"),
                new PontoAtencaoResponse(
                        NivelPontoAtencao.INFO,
                        "Maior foco de despesa",
                        "Moradia concentra 45,0% das despesas do período."),
                List.of(new EvolucaoMensalItemResponse(
                        "2026-12", "Dez/26", new BigDecimal("5000.00"), new BigDecimal("2000.00"))));

        when(dashboardResumoService.obterResumo(LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31)))
                .thenReturn(response);

        mockMvc.perform(get("/api/v1/dashboard/resumo")
                        .param("dataInicio", "2026-12-01")
                        .param("dataFim", "2026-12-31"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalReceitas").value(5000.00))
                .andExpect(jsonPath("$.totalDespesas").value(2000.00))
                .andExpect(jsonPath("$.saldoAtual").value(3000.00))
                .andExpect(jsonPath("$.maiorCategoriaDespesa.categoriaNome").value("Moradia"))
                .andExpect(jsonPath("$.tendenciaSaldo.status").value("MELHORA"))
                .andExpect(jsonPath("$.pontoAtencao.nivel").value("INFO"))
                .andExpect(jsonPath("$.evolucaoMensal[0].mes").value("2026-12"));
    }

    @Test
    void deveRetornar400QuandoPeriodoForInvalido() throws Exception {
        when(dashboardResumoService.obterResumo(LocalDate.of(2026, 12, 31), LocalDate.of(2026, 12, 1)))
                .thenThrow(new PeriodoInvalidoException("A data inicial não pode ser posterior à data final."));

        mockMvc.perform(get("/api/v1/dashboard/resumo")
                        .param("dataInicio", "2026-12-31")
                        .param("dataFim", "2026-12-01"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.title").value("Período inválido"));
    }
}
