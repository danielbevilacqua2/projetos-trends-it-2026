package com.trendsit.smartcash.dto;

import java.time.LocalDate;

public record PeriodoResponse(
        LocalDate dataInicio,
        LocalDate dataFim) {
}
