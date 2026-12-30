package com.trendsit.smartcash.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

import com.trendsit.smartcash.domain.Categoria;
import com.trendsit.smartcash.domain.Movimentacao;
import com.trendsit.smartcash.domain.TipoMovimentacao;
import com.trendsit.smartcash.dto.DashboardResumoResponse;
import com.trendsit.smartcash.dto.NivelPontoAtencao;
import com.trendsit.smartcash.dto.StatusTendenciaSaldo;
import com.trendsit.smartcash.exception.PeriodoInvalidoException;
import com.trendsit.smartcash.repository.DespesaPorCategoriaProjection;
import com.trendsit.smartcash.repository.MovimentacaoRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class DashboardResumoServiceTest {

    @Mock
    private MovimentacaoRepository movimentacaoRepository;

    private DashboardResumoService service;

    @BeforeEach
    void setUp() {
        Clock fixedClock = Clock.fixed(Instant.parse("2026-12-15T12:00:00Z"), ZoneId.of("America/Sao_Paulo"));
        this.service = new DashboardResumoService(
                movimentacaoRepository,
                new TendenciaSaldoCalculator(),
                new PontoAtencaoEvaluator(),
                fixedClock);
    }

    @Test
    void deveCalcularResumoCompletoComZeroFillDeSeisMeses() {
        LocalDate inicioDez = LocalDate.of(2026, 12, 1);
        LocalDate fimDez = LocalDate.of(2026, 12, 31);
        LocalDate inicioNov = LocalDate.of(2026, 11, 1);
        LocalDate fimNov = LocalDate.of(2026, 11, 30);
        LocalDate inicioSeisMeses = LocalDate.of(2026, 7, 1);

        when(movimentacaoRepository.somarValorPorTipoNoPeriodo(TipoMovimentacao.ENTRADA, inicioDez, fimDez))
                .thenReturn(Optional.of(new BigDecimal("5000.00")));
        when(movimentacaoRepository.somarValorPorTipoNoPeriodo(TipoMovimentacao.SAIDA, inicioDez, fimDez))
                .thenReturn(Optional.of(new BigDecimal("2000.00")));
        when(movimentacaoRepository.countByDataMovimentacaoBetween(inicioDez, fimDez)).thenReturn(4L);

        when(movimentacaoRepository.somarPorCategoriaNoPeriodo(TipoMovimentacao.SAIDA, inicioDez, fimDez))
                .thenReturn(List.of(
                        new DespesaPorCategoriaProjection(5L, "Alimentação", new BigDecimal("1000.00")),
                        new DespesaPorCategoriaProjection(6L, "Moradia", new BigDecimal("1000.00"))));

        when(movimentacaoRepository.countByDataMovimentacaoBetween(inicioNov, fimNov)).thenReturn(2L);
        when(movimentacaoRepository.somarValorPorTipoNoPeriodo(TipoMovimentacao.ENTRADA, inicioNov, fimNov))
                .thenReturn(Optional.of(new BigDecimal("4000.00")));
        when(movimentacaoRepository.somarValorPorTipoNoPeriodo(TipoMovimentacao.SAIDA, inicioNov, fimNov))
                .thenReturn(Optional.of(new BigDecimal("2000.00")));

        Categoria salario = new Categoria("Salário", TipoMovimentacao.ENTRADA);
        Categoria alimentacao = new Categoria("Alimentação", TipoMovimentacao.SAIDA);
        when(movimentacaoRepository.findByDataMovimentacaoBetweenOrderByDataMovimentacaoAsc(inicioSeisMeses, fimDez))
                .thenReturn(List.of(
                        new Movimentacao("Salário Nov", new BigDecimal("4000.00"), TipoMovimentacao.ENTRADA,
                                LocalDate.of(2026, 11, 5), salario),
                        new Movimentacao("Salário Dez", new BigDecimal("5000.00"), TipoMovimentacao.ENTRADA,
                                LocalDate.of(2026, 12, 5), salario),
                        new Movimentacao("Mercado Dez", new BigDecimal("2000.00"), TipoMovimentacao.SAIDA,
                                LocalDate.of(2026, 12, 10), alimentacao)));

        DashboardResumoResponse resumo = service.obterResumo(null, null);

        assertThat(resumo.periodo().dataInicio()).isEqualTo(inicioDez);
        assertThat(resumo.periodo().dataFim()).isEqualTo(fimDez);
        assertThat(resumo.totalReceitas()).isEqualByComparingTo("5000.00");
        assertThat(resumo.totalDespesas()).isEqualByComparingTo("2000.00");
        assertThat(resumo.saldoAtual()).isEqualByComparingTo("3000.00");
        assertThat(resumo.maiorCategoriaDespesa().categoriaNome()).isEqualTo("Alimentação");
        assertThat(resumo.maiorCategoriaDespesa().percentual()).isEqualByComparingTo("50.00");
        assertThat(resumo.tendenciaSaldo().status()).isEqualTo(StatusTendenciaSaldo.MELHORA);
        assertThat(resumo.tendenciaSaldo().variacaoPercentual()).isEqualByComparingTo("50.00");
        assertThat(resumo.pontoAtencao().nivel()).isEqualTo(NivelPontoAtencao.ATENCAO);

        assertThat(resumo.evolucaoMensal()).hasSize(6);
        assertThat(resumo.evolucaoMensal().get(0).mes()).isEqualTo("2026-07");
        assertThat(resumo.evolucaoMensal().get(0).totalReceitas()).isEqualByComparingTo("0.00");
        assertThat(resumo.evolucaoMensal().get(0).totalDespesas()).isEqualByComparingTo("0.00");
        assertThat(resumo.evolucaoMensal().get(4).mes()).isEqualTo("2026-11");
        assertThat(resumo.evolucaoMensal().get(4).totalReceitas()).isEqualByComparingTo("4000.00");
        assertThat(resumo.evolucaoMensal().get(5).mes()).isEqualTo("2026-12");
        assertThat(resumo.evolucaoMensal().get(5).totalDespesas()).isEqualByComparingTo("2000.00");
    }

    @Test
    void deveLancarPeriodoInvalidoQuandoDatasForemInvertidasOuIncompletas() {
        assertThatThrownBy(() -> service.obterResumo(LocalDate.of(2026, 12, 31), LocalDate.of(2026, 12, 1)))
                .isInstanceOf(PeriodoInvalidoException.class);

        assertThatThrownBy(() -> service.obterResumo(LocalDate.of(2026, 12, 1), null))
                .isInstanceOf(PeriodoInvalidoException.class);
    }

    @Test
    void deveRetornarEstadoZeradoENeutroQuandoPeriodoEstiverVazio() {
        LocalDate inicio = LocalDate.of(2026, 12, 1);
        LocalDate fim = LocalDate.of(2026, 12, 31);
        LocalDate inicioNov = LocalDate.of(2026, 11, 1);
        LocalDate fimNov = LocalDate.of(2026, 11, 30);

        when(movimentacaoRepository.somarValorPorTipoNoPeriodo(TipoMovimentacao.ENTRADA, inicio, fim))
                .thenReturn(Optional.empty());
        when(movimentacaoRepository.somarValorPorTipoNoPeriodo(TipoMovimentacao.SAIDA, inicio, fim))
                .thenReturn(Optional.empty());
        when(movimentacaoRepository.countByDataMovimentacaoBetween(inicio, fim)).thenReturn(0L);
        when(movimentacaoRepository.countByDataMovimentacaoBetween(inicioNov, fimNov)).thenReturn(0L);
        when(movimentacaoRepository.findByDataMovimentacaoBetweenOrderByDataMovimentacaoAsc(
                LocalDate.of(2026, 7, 1), fim)).thenReturn(List.of());

        DashboardResumoResponse resumo = service.obterResumo(inicio, fim);

        assertThat(resumo.totalReceitas()).isEqualByComparingTo("0.00");
        assertThat(resumo.totalDespesas()).isEqualByComparingTo("0.00");
        assertThat(resumo.saldoAtual()).isEqualByComparingTo("0.00");
        assertThat(resumo.despesasPorCategoria()).isEmpty();
        assertThat(resumo.maiorCategoriaDespesa()).isNull();
        assertThat(resumo.tendenciaSaldo().status()).isEqualTo(StatusTendenciaSaldo.SEM_BASE);
        assertThat(resumo.pontoAtencao().nivel()).isEqualTo(NivelPontoAtencao.NEUTRO);
        assertThat(resumo.evolucaoMensal()).hasSize(6);
    }
}
