package com.trendsit.smartcash.repository;

import com.trendsit.smartcash.domain.Movimentacao;
import com.trendsit.smartcash.domain.TipoMovimentacao;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MovimentacaoRepository
        extends JpaRepository<Movimentacao, Long>, JpaSpecificationExecutor<Movimentacao> {

    @Override
    @EntityGraph(attributePaths = "categoria")
    Page<Movimentacao> findAll(Specification<Movimentacao> spec, Pageable pageable);

    @EntityGraph(attributePaths = "categoria")
    Optional<Movimentacao> findWithCategoriaById(Long id);

    @Query("""
            SELECT SUM(m.valor)
            FROM Movimentacao m
            WHERE m.tipo = :tipo
              AND m.dataMovimentacao BETWEEN :dataInicio AND :dataFim
            """)
    Optional<BigDecimal> somarValorPorTipoNoPeriodo(
            @Param("tipo") TipoMovimentacao tipo,
            @Param("dataInicio") LocalDate dataInicio,
            @Param("dataFim") LocalDate dataFim);

    long countByDataMovimentacaoBetween(LocalDate dataInicio, LocalDate dataFim);

    @Query("""
            SELECT new com.trendsit.smartcash.repository.DespesaPorCategoriaProjection(
                c.id,
                c.nome,
                SUM(m.valor)
            )
            FROM Movimentacao m
            JOIN m.categoria c
            WHERE m.tipo = :tipo
              AND m.dataMovimentacao BETWEEN :dataInicio AND :dataFim
            GROUP BY c.id, c.nome
            ORDER BY SUM(m.valor) DESC, c.nome ASC
            """)
    List<DespesaPorCategoriaProjection> somarPorCategoriaNoPeriodo(
            @Param("tipo") TipoMovimentacao tipo,
            @Param("dataInicio") LocalDate dataInicio,
            @Param("dataFim") LocalDate dataFim);

    List<Movimentacao> findByDataMovimentacaoBetweenOrderByDataMovimentacaoAsc(
            LocalDate dataInicio,
            LocalDate dataFim);
}
