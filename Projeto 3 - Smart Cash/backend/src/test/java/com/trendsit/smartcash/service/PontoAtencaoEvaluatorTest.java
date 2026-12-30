package com.trendsit.smartcash.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.trendsit.smartcash.dto.DespesaCategoriaResponse;
import com.trendsit.smartcash.dto.NivelPontoAtencao;
import com.trendsit.smartcash.dto.PontoAtencaoResponse;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class PontoAtencaoEvaluatorTest {

    private final PontoAtencaoEvaluator evaluator = new PontoAtencaoEvaluator();

    @Test
    void deveRetornarCriticoQuandoSaldoForNegativo() {
        DespesaCategoriaResponse maior = new DespesaCategoriaResponse(
                6L, "Moradia", new BigDecimal("1200.00"), new BigDecimal("80.00"));

        PontoAtencaoResponse res = evaluator.avaliar(
                new BigDecimal("1000.00"), new BigDecimal("1500.00"), maior);

        assertThat(res.nivel()).isEqualTo(NivelPontoAtencao.CRITICO);
        assertThat(res.mensagem()).contains("500,00").contains("Moradia");
    }

    @Test
    void deveRetornarAtencaoQuandoSaldoZeradoComMovimentacao() {
        DespesaCategoriaResponse maior = new DespesaCategoriaResponse(
                5L, "Alimentação", new BigDecimal("600.00"), new BigDecimal("60.00"));

        PontoAtencaoResponse res = evaluator.avaliar(
                new BigDecimal("1000.00"), new BigDecimal("1000.00"), maior);

        assertThat(res.nivel()).isEqualTo(NivelPontoAtencao.ATENCAO);
        assertThat(res.titulo()).contains("Saldo zerado");
        assertThat(res.mensagem()).contains("Alimentação");
    }

    @Test
    void deveRetornarAtencaoQuandoMaiorCategoriaAtingirLimiarDeCinquentaPorCento() {
        DespesaCategoriaResponse maior = new DespesaCategoriaResponse(
                6L, "Moradia", new BigDecimal("1000.00"), new BigDecimal("50.00"));

        PontoAtencaoResponse res = evaluator.avaliar(
                new BigDecimal("5000.00"), new BigDecimal("2000.00"), maior);

        assertThat(res.nivel()).isEqualTo(NivelPontoAtencao.ATENCAO);
        assertThat(res.mensagem()).contains("Moradia").contains("50");
    }

    @Test
    void deveRetornarInfoQuandoSaldoPositivoEConcentracaoAbaixoDeCinquentaPorCento() {
        DespesaCategoriaResponse maior = new DespesaCategoriaResponse(
                6L, "Moradia", new BigDecimal("900.00"), new BigDecimal("45.00"));

        PontoAtencaoResponse res = evaluator.avaliar(
                new BigDecimal("5000.00"), new BigDecimal("2000.00"), maior);

        assertThat(res.nivel()).isEqualTo(NivelPontoAtencao.INFO);
        assertThat(res.mensagem()).contains("Moradia").contains("45");
    }

    @Test
    void deveRetornarNeutroQuandoNaoHouverDespesas() {
        PontoAtencaoResponse res = evaluator.avaliar(
                new BigDecimal("3000.00"), BigDecimal.ZERO, null);

        assertThat(res.nivel()).isEqualTo(NivelPontoAtencao.NEUTRO);
        assertThat(res.mensagem()).contains("Nenhuma despesa");
    }
}
