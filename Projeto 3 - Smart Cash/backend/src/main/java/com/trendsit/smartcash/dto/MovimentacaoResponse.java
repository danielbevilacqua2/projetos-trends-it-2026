package com.trendsit.smartcash.dto;

import com.trendsit.smartcash.domain.Movimentacao;
import com.trendsit.smartcash.domain.TipoMovimentacao;
import java.math.BigDecimal;
import java.time.LocalDate;

public record MovimentacaoResponse(
        Long id,
        String descricao,
        BigDecimal valor,
        TipoMovimentacao tipo,
        LocalDate data,
        CategoriaResponse categoria) {

    public static MovimentacaoResponse from(Movimentacao movimentacao) {
        return new MovimentacaoResponse(
                movimentacao.getId(),
                movimentacao.getDescricao(),
                movimentacao.getValor(),
                movimentacao.getTipo(),
                movimentacao.getDataMovimentacao(),
                CategoriaResponse.from(movimentacao.getCategoria()));
    }
}
