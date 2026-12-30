package com.trendsit.smartcash.dto;

import java.math.BigDecimal;
import java.util.List;

public record DashboardResumoResponse(
        PeriodoResponse periodo,
        BigDecimal totalReceitas,
        BigDecimal totalDespesas,
        BigDecimal saldoAtual,
        long totalMovimentacoes,
        List<DespesaCategoriaResponse> despesasPorCategoria,
        DespesaCategoriaResponse maiorCategoriaDespesa,
        TendenciaSaldoResponse tendenciaSaldo,
        PontoAtencaoResponse pontoAtencao,
        List<EvolucaoMensalItemResponse> evolucaoMensal) {
}
