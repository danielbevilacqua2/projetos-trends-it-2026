package com.trendsit.smartcash.dto;

import java.math.BigDecimal;

public record EvolucaoMensalItemResponse(
        String mes,
        String label,
        BigDecimal totalReceitas,
        BigDecimal totalDespesas) {
}
