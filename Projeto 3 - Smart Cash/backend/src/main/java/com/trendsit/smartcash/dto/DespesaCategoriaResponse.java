package com.trendsit.smartcash.dto;

import java.math.BigDecimal;

public record DespesaCategoriaResponse(
        Long categoriaId,
        String categoriaNome,
        BigDecimal total,
        BigDecimal percentual) {
}
