package com.trendsit.smartcash.repository;

import java.math.BigDecimal;

public record DespesaPorCategoriaProjection(
        Long categoriaId,
        String categoriaNome,
        BigDecimal total) {
}
