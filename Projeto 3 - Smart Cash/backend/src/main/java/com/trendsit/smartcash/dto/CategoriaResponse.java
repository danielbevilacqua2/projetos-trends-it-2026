package com.trendsit.smartcash.dto;

import com.trendsit.smartcash.domain.Categoria;
import com.trendsit.smartcash.domain.TipoMovimentacao;

public record CategoriaResponse(
        Long id,
        String nome,
        TipoMovimentacao tipo) {

    public static CategoriaResponse from(Categoria categoria) {
        return new CategoriaResponse(
                categoria.getId(),
                categoria.getNome(),
                categoria.getTipo());
    }
}
