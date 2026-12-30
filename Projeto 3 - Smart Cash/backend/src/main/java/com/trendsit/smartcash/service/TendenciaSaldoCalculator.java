package com.trendsit.smartcash.service;

import com.trendsit.smartcash.dto.StatusTendenciaSaldo;
import com.trendsit.smartcash.dto.TendenciaSaldoResponse;
import java.math.BigDecimal;
import java.math.RoundingMode;
import org.springframework.stereotype.Component;

@Component
public class TendenciaSaldoCalculator {

    private static final BigDecimal CEM = new BigDecimal("100");
    private static final BigDecimal ZERO_ESCALA_2 = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

    public TendenciaSaldoResponse calcular(
            BigDecimal saldoAtual,
            BigDecimal saldoAnterior,
            long totalMovimentacoesPeriodoAnterior) {
        if (totalMovimentacoesPeriodoAnterior <= 0) {
            return new TendenciaSaldoResponse(
                    StatusTendenciaSaldo.SEM_BASE,
                    null,
                    null,
                    null,
                    "Sem base de comparação no período anterior");
        }

        BigDecimal atual = normalizar(saldoAtual);
        BigDecimal anterior = normalizar(saldoAnterior);
        BigDecimal variacaoAbsoluta = atual.subtract(anterior).setScale(2, RoundingMode.HALF_UP);

        StatusTendenciaSaldo status;
        String mensagem;
        int comparacao = variacaoAbsoluta.compareTo(BigDecimal.ZERO);
        if (comparacao > 0) {
            status = StatusTendenciaSaldo.MELHORA;
            mensagem = "Saldo melhorou em relação ao período anterior";
        } else if (comparacao < 0) {
            status = StatusTendenciaSaldo.PIORA;
            mensagem = "Saldo piorou em relação ao período anterior";
        } else {
            status = StatusTendenciaSaldo.ESTAVEL;
            mensagem = "Saldo estável em relação ao período anterior";
        }

        BigDecimal variacaoPercentual = null;
        if (anterior.compareTo(BigDecimal.ZERO) != 0) {
            variacaoPercentual = variacaoAbsoluta
                    .multiply(CEM)
                    .divide(anterior.abs(), 2, RoundingMode.HALF_UP);
        }

        return new TendenciaSaldoResponse(
                status,
                anterior,
                variacaoAbsoluta,
                variacaoPercentual,
                mensagem);
    }

    private BigDecimal normalizar(BigDecimal valor) {
        return valor == null ? ZERO_ESCALA_2 : valor.setScale(2, RoundingMode.HALF_UP);
    }
}
