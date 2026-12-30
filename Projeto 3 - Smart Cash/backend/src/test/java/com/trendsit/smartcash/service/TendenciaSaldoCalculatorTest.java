package com.trendsit.smartcash.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.trendsit.smartcash.dto.StatusTendenciaSaldo;
import com.trendsit.smartcash.dto.TendenciaSaldoResponse;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class TendenciaSaldoCalculatorTest {

    private final TendenciaSaldoCalculator calculator = new TendenciaSaldoCalculator();

    @Test
    void deveRetornarSemBaseQuandoPeriodoAnteriorNaoPossuiMovimentacoes() {
        TendenciaSaldoResponse res = calculator.calcular(new BigDecimal("1500.00"), BigDecimal.ZERO, 0L);

        assertThat(res.status()).isEqualTo(StatusTendenciaSaldo.SEM_BASE);
        assertThat(res.saldoPeriodoAnterior()).isNull();
        assertThat(res.variacaoAbsoluta()).isNull();
        assertThat(res.variacaoPercentual()).isNull();
        assertThat(res.mensagem()).contains("Sem base");
    }

    @Test
    void deveCalcularMelhoraNormalComPercentualExato() {
        TendenciaSaldoResponse res = calculator.calcular(new BigDecimal("1500.00"), new BigDecimal("1000.00"), 3L);

        assertThat(res.status()).isEqualTo(StatusTendenciaSaldo.MELHORA);
        assertThat(res.variacaoAbsoluta()).isEqualByComparingTo("500.00");
        assertThat(res.variacaoPercentual()).isEqualByComparingTo("50.00");
    }

    @Test
    void deveCalcularPioraNormalComPercentualNegativo() {
        TendenciaSaldoResponse res = calculator.calcular(new BigDecimal("600.00"), new BigDecimal("1000.00"), 2L);

        assertThat(res.status()).isEqualTo(StatusTendenciaSaldo.PIORA);
        assertThat(res.variacaoAbsoluta()).isEqualByComparingTo("-400.00");
        assertThat(res.variacaoPercentual()).isEqualByComparingTo("-40.00");
    }

    @Test
    void deveCalcularEstabilidadeQuandoSaldosForemIguais() {
        TendenciaSaldoResponse res = calculator.calcular(new BigDecimal("800.00"), new BigDecimal("800.00"), 4L);

        assertThat(res.status()).isEqualTo(StatusTendenciaSaldo.ESTAVEL);
        assertThat(res.variacaoAbsoluta()).isEqualByComparingTo("0.00");
        assertThat(res.variacaoPercentual()).isEqualByComparingTo("0.00");
    }

    @Test
    void deveEvitarDivisaoPorZeroQuandoSaldoAnteriorForZeroComMovimentacoes() {
        TendenciaSaldoResponse res = calculator.calcular(new BigDecimal("300.00"), BigDecimal.ZERO, 2L);

        assertThat(res.status()).isEqualTo(StatusTendenciaSaldo.MELHORA);
        assertThat(res.variacaoAbsoluta()).isEqualByComparingTo("300.00");
        assertThat(res.variacaoPercentual()).isNull();
    }

    @Test
    void deveUsarValorAbsolutoNoDenominadorQuandoSaldoAnteriorForNegativoReduzindoDeficit() {
        TendenciaSaldoResponse res = calculator.calcular(new BigDecimal("-200.00"), new BigDecimal("-500.00"), 5L);

        assertThat(res.status()).isEqualTo(StatusTendenciaSaldo.MELHORA);
        assertThat(res.variacaoAbsoluta()).isEqualByComparingTo("300.00");
        assertThat(res.variacaoPercentual()).isEqualByComparingTo("60.00");
    }
}
