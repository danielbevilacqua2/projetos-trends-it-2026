package com.trendsit.smartcash.service;

import com.trendsit.smartcash.domain.Categoria;
import com.trendsit.smartcash.domain.Movimentacao;
import com.trendsit.smartcash.domain.TipoMovimentacao;
import com.trendsit.smartcash.dto.MovimentacaoRequest;
import com.trendsit.smartcash.dto.MovimentacaoResponse;
import com.trendsit.smartcash.exception.PeriodoInvalidoException;
import com.trendsit.smartcash.exception.RecursoNaoEncontradoException;
import com.trendsit.smartcash.exception.RegraNegocioException;
import com.trendsit.smartcash.repository.CategoriaRepository;
import com.trendsit.smartcash.repository.MovimentacaoRepository;
import jakarta.persistence.criteria.Predicate;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MovimentacaoService {

    private static final int MAX_PAGE_SIZE = 100;
    private static final Sort DEFAULT_SORT = Sort.by(
            Sort.Order.desc("dataMovimentacao"),
            Sort.Order.desc("id"));

    private final MovimentacaoRepository movimentacaoRepository;
    private final CategoriaRepository categoriaRepository;

    public MovimentacaoService(
            MovimentacaoRepository movimentacaoRepository,
            CategoriaRepository categoriaRepository) {
        this.movimentacaoRepository = movimentacaoRepository;
        this.categoriaRepository = categoriaRepository;
    }

    @Transactional(readOnly = true)
    public Page<MovimentacaoResponse> listar(
            LocalDate dataInicio,
            LocalDate dataFim,
            TipoMovimentacao tipo,
            Long categoriaId,
            Pageable pageable) {
        validarPeriodo(dataInicio, dataFim);

        Specification<Movimentacao> spec = construirSpecification(dataInicio, dataFim, tipo, categoriaId);
        Pageable pageableNormalizado = normalizarPageable(pageable);

        return movimentacaoRepository.findAll(spec, pageableNormalizado)
                .map(MovimentacaoResponse::from);
    }

    @Transactional(readOnly = true)
    public MovimentacaoResponse buscarPorId(Long id) {
        Movimentacao movimentacao = movimentacaoRepository.findWithCategoriaById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException(
                        "Movimentação com id " + id + " não encontrada."));
        return MovimentacaoResponse.from(movimentacao);
    }

    @Transactional
    public MovimentacaoResponse criar(MovimentacaoRequest request) {
        Categoria categoria = buscarCategoriaEValidarTipo(request.categoriaId(), request.tipo());

        Movimentacao nova = new Movimentacao(
                request.descricao().trim(),
                normalizarValor(request.valor()),
                request.tipo(),
                request.data(),
                categoria);

        Movimentacao salva = movimentacaoRepository.save(nova);
        return MovimentacaoResponse.from(salva);
    }

    @Transactional
    public MovimentacaoResponse atualizar(Long id, MovimentacaoRequest request) {
        Movimentacao existente = movimentacaoRepository.findWithCategoriaById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException(
                        "Movimentação com id " + id + " não encontrada."));

        Categoria categoria = buscarCategoriaEValidarTipo(request.categoriaId(), request.tipo());

        existente.atualizar(
                request.descricao().trim(),
                normalizarValor(request.valor()),
                request.tipo(),
                request.data(),
                categoria);

        Movimentacao atualizada = movimentacaoRepository.save(existente);
        return MovimentacaoResponse.from(atualizada);
    }

    @Transactional
    public void excluir(Long id) {
        if (!movimentacaoRepository.existsById(id)) {
            throw new RecursoNaoEncontradoException("Movimentação com id " + id + " não encontrada.");
        }
        movimentacaoRepository.deleteById(id);
    }

    private Categoria buscarCategoriaEValidarTipo(Long categoriaId, TipoMovimentacao tipoMovimentacao) {
        Categoria categoria = categoriaRepository.findById(categoriaId)
                .orElseThrow(() -> new RecursoNaoEncontradoException(
                        "Categoria com id " + categoriaId + " não encontrada."));

        if (categoria.getTipo() != tipoMovimentacao) {
            throw new RegraNegocioException(
                    "A categoria '" + categoria.getNome() + "' é do tipo " + categoria.getTipo()
                            + " e não pode ser usada em uma movimentação do tipo " + tipoMovimentacao + ".");
        }
        return categoria;
    }

    private void validarPeriodo(LocalDate dataInicio, LocalDate dataFim) {
        if (dataInicio != null && dataFim != null && dataInicio.isAfter(dataFim)) {
            throw new PeriodoInvalidoException("A data inicial não pode ser posterior à data final.");
        }
    }

    private Specification<Movimentacao> construirSpecification(
            LocalDate dataInicio,
            LocalDate dataFim,
            TipoMovimentacao tipo,
            Long categoriaId) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (dataInicio != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("dataMovimentacao"), dataInicio));
            }
            if (dataFim != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("dataMovimentacao"), dataFim));
            }
            if (tipo != null) {
                predicates.add(cb.equal(root.get("tipo"), tipo));
            }
            if (categoriaId != null) {
                predicates.add(cb.equal(root.get("categoria").get("id"), categoriaId));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    private Pageable normalizarPageable(Pageable pageable) {
        int size = Math.min(Math.max(pageable.getPageSize(), 1), MAX_PAGE_SIZE);
        Sort sort = pageable.getSort().isSorted() ? pageable.getSort() : DEFAULT_SORT;
        return PageRequest.of(Math.max(pageable.getPageNumber(), 0), size, sort);
    }

    private BigDecimal normalizarValor(BigDecimal valor) {
        return valor.setScale(2, RoundingMode.HALF_UP);
    }
}
