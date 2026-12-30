package com.trendsit.smartcash.dto;

public record PontoAtencaoResponse(
        NivelPontoAtencao nivel,
        String titulo,
        String mensagem) {
}
