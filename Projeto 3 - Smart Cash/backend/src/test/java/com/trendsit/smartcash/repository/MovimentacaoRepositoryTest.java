package com.trendsit.smartcash.repository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.trendsit.smartcash.domain.Categoria;
import com.trendsit.smartcash.domain.Movimentacao;
import com.trendsit.smartcash.domain.TipoMovimentacao;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.test.context.ActiveProfiles;

@DataJpaTest
@ActiveProfiles("test")
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class MovimentacaoRepositoryTest {

    @Autowired
    private CategoriaRepository categoriaRepository;

    @Autowired
    private MovimentacaoRepository movimentacaoRepository;

    @Test
    void deveCarregarOnzeCategoriasSeedEFiltrarPorTipo() {
        List<Categoria> todas = categoriaRepository.findAllByOrderByTipoAscNomeAsc();
        List<Categoria> entradas = categoriaRepository.findByTipoOrderByNomeAsc(TipoMovimentacao.ENTRADA);
        List<Categoria> saidas = categoriaRepository.findByTipoOrderByNomeAsc(TipoMovimentacao.SAIDA);

        assertThat(todas).hasSize(11);
        assertThat(entradas).hasSize(4);
        assertThat(saidas).hasSize(7);
        assertThat(saidas).extracting(Categoria::getNome).contains("Alimentação", "Moradia", "Transporte");
    }

    @Test
    void devePersistirBuscarComSpecificationESomarComBigDecimal() {
        Categoria salario = buscarCategoriaPorNome("Salário");
        Categoria alimentacao = buscarCategoriaPorNome("Alimentação");

        movimentacaoRepository.saveAndFlush(new Movimentacao(
                "Salário Dezembro",
                new BigDecimal("5000.50"),
                TipoMovimentacao.ENTRADA,
                LocalDate.of(2026, 12, 5),
                salario));
        movimentacaoRepository.saveAndFlush(new Movimentacao(
                "Supermercado",
                new BigDecimal("350.25"),
                TipoMovimentacao.SAIDA,
                LocalDate.of(2026, 12, 10),
                alimentacao));

        Specification<Movimentacao> specSaidasDezembro = (root, query, cb) -> cb.and(
                cb.equal(root.get("tipo"), TipoMovimentacao.SAIDA),
                cb.between(root.get("dataMovimentacao"), LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31)));

        Page<Movimentacao> pagina = movimentacaoRepository.findAll(specSaidasDezembro, PageRequest.of(0, 10));

        assertThat(pagina.getTotalElements()).isEqualTo(1);
        assertThat(pagina.getContent().getFirst().getCategoria().getNome()).isEqualTo("Alimentação");

        BigDecimal somaEntradas = movimentacaoRepository
                .somarValorPorTipoNoPeriodo(TipoMovimentacao.ENTRADA, LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31))
                .orElse(BigDecimal.ZERO);
        BigDecimal somaPeriodoVazio = movimentacaoRepository
                .somarValorPorTipoNoPeriodo(TipoMovimentacao.SAIDA, LocalDate.of(2025, 1, 1), LocalDate.of(2025, 1, 31))
                .orElse(BigDecimal.ZERO);

        assertThat(somaEntradas).isEqualByComparingTo("5000.50");
        assertThat(somaPeriodoVazio).isEqualByComparingTo("0.00");
        assertThat(movimentacaoRepository.countByDataMovimentacaoBetween(
                LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31))).isEqualTo(2);
    }

    @Test
    void deveAgregarDespesasPorCategoriaComDesempateAlfabetico() {
        Categoria moradia = buscarCategoriaPorNome("Moradia");
        Categoria alimentacao = buscarCategoriaPorNome("Alimentação");
        Categoria transporte = buscarCategoriaPorNome("Transporte");

        movimentacaoRepository.saveAndFlush(new Movimentacao(
                "Aluguel", new BigDecimal("1000.00"), TipoMovimentacao.SAIDA, LocalDate.of(2026, 12, 2), moradia));
        movimentacaoRepository.saveAndFlush(new Movimentacao(
                "Mercado A", new BigDecimal("400.00"), TipoMovimentacao.SAIDA, LocalDate.of(2026, 12, 4), alimentacao));
        movimentacaoRepository.saveAndFlush(new Movimentacao(
                "Mercado B", new BigDecimal("100.00"), TipoMovimentacao.SAIDA, LocalDate.of(2026, 12, 6), alimentacao));
        movimentacaoRepository.saveAndFlush(new Movimentacao(
                "Combustível", new BigDecimal("500.00"), TipoMovimentacao.SAIDA, LocalDate.of(2026, 12, 8), transporte));

        List<DespesaPorCategoriaProjection> agregacao = movimentacaoRepository.somarPorCategoriaNoPeriodo(
                TipoMovimentacao.SAIDA,
                LocalDate.of(2026, 12, 1),
                LocalDate.of(2026, 12, 31));

        assertThat(agregacao).hasSize(3);
        assertThat(agregacao.get(0).categoriaNome()).isEqualTo("Moradia");
        assertThat(agregacao.get(0).total()).isEqualByComparingTo("1000.00");
        // Empate em 500.00: Alimentação vem antes de Transporte (ordem alfabética crescente)
        assertThat(agregacao.get(1).categoriaNome()).isEqualTo("Alimentação");
        assertThat(agregacao.get(1).total()).isEqualByComparingTo("500.00");
        assertThat(agregacao.get(2).categoriaNome()).isEqualTo("Transporte");
        assertThat(agregacao.get(2).total()).isEqualByComparingTo("500.00");
    }

    @Test
    void deveRejeitarValorZeroPelaConstraintCheck() {
        Categoria alimentacao = buscarCategoriaPorNome("Alimentação");
        Movimentacao invalida = new Movimentacao(
                "Valor zero",
                BigDecimal.ZERO,
                TipoMovimentacao.SAIDA,
                LocalDate.of(2026, 12, 10),
                alimentacao);

        assertThatThrownBy(() -> movimentacaoRepository.saveAndFlush(invalida))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void deveRejeitarValorNegativoPelaConstraintCheck() {
        Categoria alimentacao = buscarCategoriaPorNome("Alimentação");
        Movimentacao invalida = new Movimentacao(
                "Valor negativo",
                new BigDecimal("-25.00"),
                TipoMovimentacao.SAIDA,
                LocalDate.of(2026, 12, 10),
                alimentacao);

        assertThatThrownBy(() -> movimentacaoRepository.saveAndFlush(invalida))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    private Categoria buscarCategoriaPorNome(String nome) {
        return categoriaRepository.findAllByOrderByTipoAscNomeAsc().stream()
                .filter(c -> c.getNome().equals(nome))
                .findFirst()
                .orElseThrow();
    }
}
