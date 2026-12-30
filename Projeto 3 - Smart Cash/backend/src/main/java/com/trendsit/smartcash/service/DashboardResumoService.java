package com.trendsit.smartcash.service;

import com.trendsit.smartcash.domain.Movimentacao;
import com.trendsit.smartcash.domain.TipoMovimentacao;
import com.trendsit.smartcash.dto.DashboardResumoResponse;
import com.trendsit.smartcash.dto.DespesaCategoriaResponse;
import com.trendsit.smartcash.dto.EvolucaoMensalItemResponse;
import com.trendsit.smartcash.dto.PeriodoResponse;
import com.trendsit.smartcash.dto.PontoAtencaoResponse;
import com.trendsit.smartcash.dto.TendenciaSaldoResponse;
import com.trendsit.smartcash.exception.PeriodoInvalidoException;
import com.trendsit.smartcash.repository.DespesaPorCategoriaProjection;
import com.trendsit.smartcash.repository.MovimentacaoRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DashboardResumoService {

    private static final BigDecimal CEM = new BigDecimal("100");
    private static final BigDecimal ZERO_MONETARIO = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    private static final int JANELA_EVOLUCAO_MESES = 6;
    private static final Locale PT_BR = Locale.of("pt", "BR");

    private final MovimentacaoRepository movimentacaoRepository;
    private final TendenciaSaldoCalculator tendenciaSaldoCalculator;
    private final PontoAtencaoEvaluator pontoAtencaoEvaluator;
    private final Clock clock;

    @Autowired
    public DashboardResumoService(
            MovimentacaoRepository movimentacaoRepository,
            TendenciaSaldoCalculator tendenciaSaldoCalculator,
            PontoAtencaoEvaluator pontoAtencaoEvaluator) {
        this(movimentacaoRepository, tendenciaSaldoCalculator, pontoAtencaoEvaluator, Clock.systemDefaultZone());
    }

    DashboardResumoService(
            MovimentacaoRepository movimentacaoRepository,
            TendenciaSaldoCalculator tendenciaSaldoCalculator,
            PontoAtencaoEvaluator pontoAtencaoEvaluator,
            Clock clock) {
        this.movimentacaoRepository = movimentacaoRepository;
        this.tendenciaSaldoCalculator = tendenciaSaldoCalculator;
        this.pontoAtencaoEvaluator = pontoAtencaoEvaluator;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public DashboardResumoResponse obterResumo(LocalDate dataInicioParam, LocalDate dataFimParam) {
        PeriodoResponse periodo = resolverPeriodo(dataInicioParam, dataFimParam);
        LocalDate dataInicio = periodo.dataInicio();
        LocalDate dataFim = periodo.dataFim();

        BigDecimal totalReceitas = buscarSomaPorTipo(TipoMovimentacao.ENTRADA, dataInicio, dataFim);
        BigDecimal totalDespesas = buscarSomaPorTipo(TipoMovimentacao.SAIDA, dataInicio, dataFim);
        BigDecimal saldoAtual = totalReceitas.subtract(totalDespesas).setScale(2, RoundingMode.HALF_UP);
        long totalMovimentacoes = movimentacaoRepository.countByDataMovimentacaoBetween(dataInicio, dataFim);

        List<DespesaCategoriaResponse> despesasPorCategoria = calcularDespesasPorCategoria(
                dataInicio, dataFim, totalDespesas);
        DespesaCategoriaResponse maiorCategoriaDespesa = despesasPorCategoria.isEmpty()
                ? null
                : despesasPorCategoria.getFirst();

        PeriodoResponse periodoAnterior = calcularPeriodoAnterior(dataInicio, dataFim);
        long totalMovimentacoesAnterior = movimentacaoRepository.countByDataMovimentacaoBetween(
                periodoAnterior.dataInicio(), periodoAnterior.dataFim());
        BigDecimal saldoAnterior = ZERO_MONETARIO;
        if (totalMovimentacoesAnterior > 0) {
            BigDecimal receitasAnterior = buscarSomaPorTipo(
                    TipoMovimentacao.ENTRADA, periodoAnterior.dataInicio(), periodoAnterior.dataFim());
            BigDecimal despesasAnterior = buscarSomaPorTipo(
                    TipoMovimentacao.SAIDA, periodoAnterior.dataInicio(), periodoAnterior.dataFim());
            saldoAnterior = receitasAnterior.subtract(despesasAnterior).setScale(2, RoundingMode.HALF_UP);
        }

        TendenciaSaldoResponse tendenciaSaldo = tendenciaSaldoCalculator.calcular(
                saldoAtual, saldoAnterior, totalMovimentacoesAnterior);
        PontoAtencaoResponse pontoAtencao = pontoAtencaoEvaluator.avaliar(
                totalReceitas, totalDespesas, maiorCategoriaDespesa);
        List<EvolucaoMensalItemResponse> evolucaoMensal = calcularEvolucaoMensal(YearMonth.from(dataFim));

        return new DashboardResumoResponse(
                periodo,
                totalReceitas,
                totalDespesas,
                saldoAtual,
                totalMovimentacoes,
                despesasPorCategoria,
                maiorCategoriaDespesa,
                tendenciaSaldo,
                pontoAtencao,
                evolucaoMensal);
    }

    private PeriodoResponse resolverPeriodo(LocalDate dataInicio, LocalDate dataFim) {
        if (dataInicio == null && dataFim == null) {
            YearMonth mesAtual = YearMonth.now(clock);
            return new PeriodoResponse(mesAtual.atDay(1), mesAtual.atEndOfMonth());
        }
        if (dataInicio == null || dataFim == null) {
            throw new PeriodoInvalidoException("Informe tanto a data inicial quanto a data final do período.");
        }
        if (dataInicio.isAfter(dataFim)) {
            throw new PeriodoInvalidoException("A data inicial não pode ser posterior à data final.");
        }
        return new PeriodoResponse(dataInicio, dataFim);
    }

    private PeriodoResponse calcularPeriodoAnterior(LocalDate dataInicio, LocalDate dataFim) {
        YearMonth ymInicio = YearMonth.from(dataInicio);
        YearMonth ymFim = YearMonth.from(dataFim);
        boolean mesFechado = ymInicio.equals(ymFim)
                && dataInicio.getDayOfMonth() == 1
                && dataFim.equals(ymFim.atEndOfMonth());

        if (mesFechado) {
            YearMonth mesAnterior = ymInicio.minusMonths(1);
            return new PeriodoResponse(mesAnterior.atDay(1), mesAnterior.atEndOfMonth());
        }

        long diasInclusivos = ChronoUnit.DAYS.between(dataInicio, dataFim) + 1;
        return new PeriodoResponse(dataInicio.minusDays(diasInclusivos), dataInicio.minusDays(1));
    }

    private BigDecimal buscarSomaPorTipo(TipoMovimentacao tipo, LocalDate dataInicio, LocalDate dataFim) {
        return movimentacaoRepository.somarValorPorTipoNoPeriodo(tipo, dataInicio, dataFim)
                .map(v -> v.setScale(2, RoundingMode.HALF_UP))
                .orElse(ZERO_MONETARIO);
    }

    private List<DespesaCategoriaResponse> calcularDespesasPorCategoria(
            LocalDate dataInicio,
            LocalDate dataFim,
            BigDecimal totalDespesas) {
        if (totalDespesas.compareTo(BigDecimal.ZERO) <= 0) {
            return List.of();
        }

        List<DespesaPorCategoriaProjection> agregadas = movimentacaoRepository.somarPorCategoriaNoPeriodo(
                TipoMovimentacao.SAIDA, dataInicio, dataFim);

        return agregadas.stream()
                .map(item -> {
                    BigDecimal totalCategoria = item.total().setScale(2, RoundingMode.HALF_UP);
                    BigDecimal percentual = totalCategoria
                            .multiply(CEM)
                            .divide(totalDespesas, 2, RoundingMode.HALF_UP);
                    return new DespesaCategoriaResponse(
                            item.categoriaId(),
                            item.categoriaNome(),
                            totalCategoria,
                            percentual);
                })
                .toList();
    }

    private List<EvolucaoMensalItemResponse> calcularEvolucaoMensal(YearMonth mesFinal) {
        YearMonth mesInicial = mesFinal.minusMonths(JANELA_EVOLUCAO_MESES - 1L);
        List<Movimentacao> movimentacoes = movimentacaoRepository
                .findByDataMovimentacaoBetweenOrderByDataMovimentacaoAsc(
                        mesInicial.atDay(1),
                        mesFinal.atEndOfMonth());

        Map<YearMonth, BigDecimal> receitasPorMes = new LinkedHashMap<>();
        Map<YearMonth, BigDecimal> despesasPorMes = new LinkedHashMap<>();
        for (int i = 0; i < JANELA_EVOLUCAO_MESES; i++) {
            YearMonth mes = mesInicial.plusMonths(i);
            receitasPorMes.put(mes, ZERO_MONETARIO);
            despesasPorMes.put(mes, ZERO_MONETARIO);
        }

        for (Movimentacao mov : movimentacoes) {
            YearMonth ym = YearMonth.from(mov.getDataMovimentacao());
            if (!receitasPorMes.containsKey(ym)) {
                continue;
            }
            if (mov.getTipo() == TipoMovimentacao.ENTRADA) {
                receitasPorMes.computeIfPresent(ym, (k, atual) -> atual.add(mov.getValor()));
            } else {
                despesasPorMes.computeIfPresent(ym, (k, atual) -> atual.add(mov.getValor()));
            }
        }

        List<EvolucaoMensalItemResponse> serie = new ArrayList<>(JANELA_EVOLUCAO_MESES);
        for (YearMonth ym : receitasPorMes.keySet()) {
            serie.add(new EvolucaoMensalItemResponse(
                    ym.toString(),
                    formatarLabelMes(ym),
                    receitasPorMes.get(ym).setScale(2, RoundingMode.HALF_UP),
                    despesasPorMes.get(ym).setScale(2, RoundingMode.HALF_UP)));
        }
        return serie;
    }

    private String formatarLabelMes(YearMonth ym) {
        String mesAbrev = ym.getMonth().getDisplayName(TextStyle.SHORT, PT_BR).replace(".", "");
        String capitalizado = mesAbrev.substring(0, 1).toUpperCase(PT_BR) + mesAbrev.substring(1).toLowerCase(PT_BR);
        String anoCurto = String.format("%02d", ym.getYear() % 100);
        return capitalizado + "/" + anoCurto;
    }
}
