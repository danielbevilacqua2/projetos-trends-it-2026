package com.trendsit.smartcash.service;

import com.trendsit.smartcash.dto.DespesaCategoriaResponse;
import com.trendsit.smartcash.dto.NivelPontoAtencao;
import com.trendsit.smartcash.dto.PontoAtencaoResponse;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.util.Locale;
import org.springframework.stereotype.Component;

@Component
public class PontoAtencaoEvaluator {

    private static final BigDecimal LIMIAR_CONCENTRACAO = new BigDecimal("50.00");
    private static final Locale PT_BR = Locale.of("pt", "BR");

    public PontoAtencaoResponse avaliar(
            BigDecimal totalReceitas,
            BigDecimal totalDespesas,
            DespesaCategoriaResponse maiorCategoriaDespesa) {
        BigDecimal receitas = normalizar(totalReceitas);
        BigDecimal despesas = normalizar(totalDespesas);

        if (despesas.compareTo(receitas) > 0) {
            BigDecimal deficit = despesas.subtract(receitas).setScale(2, RoundingMode.HALF_UP);
            StringBuilder msg = new StringBuilder("As despesas superaram as receitas em ")
                    .append(formatarMoeda(deficit))
                    .append(".");
            if (maiorCategoriaDespesa != null) {
                msg.append(" ")
                        .append(maiorCategoriaDespesa.categoriaNome())
                        .append(" concentra ")
                        .append(formatarPercentual(maiorCategoriaDespesa.percentual()))
                        .append(" das despesas.");
            }
            return new PontoAtencaoResponse(
                    NivelPontoAtencao.CRITICO,
                    "Saldo negativo no período",
                    msg.toString());
        }

        if (despesas.compareTo(receitas) == 0 && despesas.compareTo(BigDecimal.ZERO) > 0) {
            StringBuilder msg = new StringBuilder("As despesas consumiram 100% das receitas do período (saldo zerado).");
            if (maiorCategoriaDespesa != null) {
                msg.append(" ")
                        .append(maiorCategoriaDespesa.categoriaNome())
                        .append(" concentra ")
                        .append(formatarPercentual(maiorCategoriaDespesa.percentual()))
                        .append(" das despesas.");
            }
            return new PontoAtencaoResponse(
                    NivelPontoAtencao.ATENCAO,
                    "Saldo zerado com movimentação",
                    msg.toString());
        }

        if (despesas.compareTo(BigDecimal.ZERO) > 0 && maiorCategoriaDespesa != null) {
            boolean concentracaoAlta = maiorCategoriaDespesa.percentual().compareTo(LIMIAR_CONCENTRACAO) >= 0;
            NivelPontoAtencao nivel = concentracaoAlta ? NivelPontoAtencao.ATENCAO : NivelPontoAtencao.INFO;
            String titulo = concentracaoAlta ? "Alta concentração de despesas" : "Maior foco de despesa";
            String mensagem = maiorCategoriaDespesa.categoriaNome()
                    + " concentra "
                    + formatarPercentual(maiorCategoriaDespesa.percentual())
                    + " das despesas do período.";
            return new PontoAtencaoResponse(nivel, titulo, mensagem);
        }

        return new PontoAtencaoResponse(
                NivelPontoAtencao.NEUTRO,
                "Sem despesas no período",
                "Nenhuma despesa registrada no período selecionado.");
    }

    private BigDecimal normalizar(BigDecimal valor) {
        return valor == null
                ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                : valor.setScale(2, RoundingMode.HALF_UP);
    }

    private String formatarMoeda(BigDecimal valor) {
        NumberFormat nf = NumberFormat.getCurrencyInstance(PT_BR);
        return nf.format(valor);
    }

    private String formatarPercentual(BigDecimal percentual) {
        NumberFormat nf = NumberFormat.getNumberInstance(PT_BR);
        nf.setMinimumFractionDigits(1);
        nf.setMaximumFractionDigits(2);
        return nf.format(percentual) + "%";
    }
}
