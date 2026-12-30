package com.trendsit.smartcash.dto;

import java.math.BigDecimal;

public record TendenciaSaldoResponse(
        StatusTendenciaSaldo status,
        BigDecimal saldoPeriodoAnterior,
        BigDecimal variacaoAbsoluta,
        BigDecimal variacaoPercentual,
        String mensagem) {
}
