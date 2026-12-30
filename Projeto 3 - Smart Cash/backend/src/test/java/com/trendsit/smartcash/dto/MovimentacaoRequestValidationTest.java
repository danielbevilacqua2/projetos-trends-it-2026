package com.trendsit.smartcash.dto;

import static org.assertj.core.api.Assertions.assertThat;

import com.trendsit.smartcash.domain.TipoMovimentacao;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Set;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

class MovimentacaoRequestValidationTest {

    private static ValidatorFactory validatorFactory;
    private static Validator validator;

    @BeforeAll
    static void setUp() {
        validatorFactory = Validation.buildDefaultValidatorFactory();
        validator = validatorFactory.getValidator();
    }

    @AfterAll
    static void tearDown() {
        validatorFactory.close();
    }

    @Test
    void deveAceitarMovimentacaoValida() {
        MovimentacaoRequest request = new MovimentacaoRequest(
                "Supermercado Semanal",
                new BigDecimal("250.75"),
                TipoMovimentacao.SAIDA,
                5L,
                LocalDate.of(2026, 12, 15));

        Set<ConstraintViolation<MovimentacaoRequest>> violations = validator.validate(request);

        assertThat(violations).isEmpty();
    }

    @Test
    void deveRejeitarValorZeroENegativo() {
        MovimentacaoRequest valorZero = new MovimentacaoRequest(
                "Teste", BigDecimal.ZERO, TipoMovimentacao.SAIDA, 5L, LocalDate.of(2026, 12, 15));
        MovimentacaoRequest valorNegativo = new MovimentacaoRequest(
                "Teste", new BigDecimal("-10.00"), TipoMovimentacao.SAIDA, 5L, LocalDate.of(2026, 12, 15));

        assertThat(validator.validate(valorZero))
                .extracting(v -> v.getPropertyPath().toString())
                .contains("valor");
        assertThat(validator.validate(valorNegativo))
                .extracting(v -> v.getPropertyPath().toString())
                .contains("valor");
    }

    @Test
    void deveRejeitarMaisDeDuasCasasDecimaisEDescricaoAcimaDoLimite() {
        String descricaoLonga = "A".repeat(121);
        MovimentacaoRequest request = new MovimentacaoRequest(
                descricaoLonga,
                new BigDecimal("100.999"),
                TipoMovimentacao.SAIDA,
                5L,
                LocalDate.of(2026, 12, 15));

        Set<ConstraintViolation<MovimentacaoRequest>> violations = validator.validate(request);

        assertThat(violations)
                .extracting(v -> v.getPropertyPath().toString())
                .containsExactlyInAnyOrder("descricao", "valor");
    }

    @Test
    void deveRejeitarCamposObrigatoriosAusentesOuEmBranco() {
        MovimentacaoRequest request = new MovimentacaoRequest("   ", null, null, null, null);

        Set<ConstraintViolation<MovimentacaoRequest>> violations = validator.validate(request);

        assertThat(violations)
                .extracting(v -> v.getPropertyPath().toString())
                .containsExactlyInAnyOrder("descricao", "valor", "tipo", "categoriaId", "data");
    }
}
