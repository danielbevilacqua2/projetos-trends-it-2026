package com.trendsit.smartcash.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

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
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class MovimentacaoServiceTest {

    @Mock
    private MovimentacaoRepository movimentacaoRepository;

    @Mock
    private CategoriaRepository categoriaRepository;

    @InjectMocks
    private MovimentacaoService movimentacaoService;

    @Test
    void deveCriarMovimentacaoValidaComBigDecimalNormalizado() {
        Categoria alimentacao = criarCategoria(5L, "Alimentação", TipoMovimentacao.SAIDA);
        MovimentacaoRequest request = new MovimentacaoRequest(
                "  Supermercado  ",
                new BigDecimal("250.5"),
                TipoMovimentacao.SAIDA,
                5L,
                LocalDate.of(2026, 12, 15));

        when(categoriaRepository.findById(5L)).thenReturn(Optional.of(alimentacao));
        when(movimentacaoRepository.save(any(Movimentacao.class))).thenAnswer(invocation -> {
            Movimentacao m = invocation.getArgument(0);
            ReflectionTestUtils.setField(m, "id", 10L);
            return m;
        });

        MovimentacaoResponse response = movimentacaoService.criar(request);

        assertThat(response.id()).isEqualTo(10L);
        assertThat(response.descricao()).isEqualTo("Supermercado");
        assertThat(response.valor()).isEqualByComparingTo("250.50");
        assertThat(response.categoria().nome()).isEqualTo("Alimentação");
    }

    @Test
    void deveLancar404QuandoCategoriaNaoExisteAoCriar() {
        MovimentacaoRequest request = new MovimentacaoRequest(
                "Supermercado", new BigDecimal("100.00"), TipoMovimentacao.SAIDA, 999L, LocalDate.of(2026, 12, 15));
        when(categoriaRepository.findById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> movimentacaoService.criar(request))
                .isInstanceOf(RecursoNaoEncontradoException.class);
    }

    @Test
    void deveLancar422QuandoTipoECategoriaDivergemAoCriar() {
        Categoria moradiaSaida = criarCategoria(6L, "Moradia", TipoMovimentacao.SAIDA);
        MovimentacaoRequest request = new MovimentacaoRequest(
                "Bônus", new BigDecimal("500.00"), TipoMovimentacao.ENTRADA, 6L, LocalDate.of(2026, 12, 15));
        when(categoriaRepository.findById(6L)).thenReturn(Optional.of(moradiaSaida));

        assertThatThrownBy(() -> movimentacaoService.criar(request))
                .isInstanceOf(RegraNegocioException.class)
                .hasMessageContaining("Moradia");
    }

    @Test
    void deveAtualizarMovimentacaoValida() {
        Categoria alimentacao = criarCategoria(5L, "Alimentação", TipoMovimentacao.SAIDA);
        Categoria transporte = criarCategoria(7L, "Transporte", TipoMovimentacao.SAIDA);
        Movimentacao existente = new Movimentacao(
                "Almoço", new BigDecimal("45.00"), TipoMovimentacao.SAIDA, LocalDate.of(2026, 12, 10), alimentacao);
        ReflectionTestUtils.setField(existente, "id", 10L);

        MovimentacaoRequest request = new MovimentacaoRequest(
                "Uber", new BigDecimal("32.90"), TipoMovimentacao.SAIDA, 7L, LocalDate.of(2026, 12, 11));

        when(movimentacaoRepository.findWithCategoriaById(10L)).thenReturn(Optional.of(existente));
        when(categoriaRepository.findById(7L)).thenReturn(Optional.of(transporte));
        when(movimentacaoRepository.save(existente)).thenReturn(existente);

        MovimentacaoResponse response = movimentacaoService.atualizar(10L, request);

        assertThat(response.descricao()).isEqualTo("Uber");
        assertThat(response.valor()).isEqualByComparingTo("32.90");
        assertThat(response.categoria().nome()).isEqualTo("Transporte");
    }

    @Test
    void deveLancar422QuandoTipoECategoriaDivergemAoAtualizar() {
        Categoria alimentacao = criarCategoria(5L, "Alimentação", TipoMovimentacao.SAIDA);
        Movimentacao existente = new Movimentacao(
                "Almoço", new BigDecimal("45.00"), TipoMovimentacao.SAIDA, LocalDate.of(2026, 12, 10), alimentacao);
        ReflectionTestUtils.setField(existente, "id", 10L);

        MovimentacaoRequest request = new MovimentacaoRequest(
                "Almoço", new BigDecimal("45.00"), TipoMovimentacao.ENTRADA, 5L, LocalDate.of(2026, 12, 10));

        when(movimentacaoRepository.findWithCategoriaById(10L)).thenReturn(Optional.of(existente));
        when(categoriaRepository.findById(5L)).thenReturn(Optional.of(alimentacao));

        assertThatThrownBy(() -> movimentacaoService.atualizar(10L, request))
                .isInstanceOf(RegraNegocioException.class);
    }

    @Test
    void deveLancar404AoExcluirMovimentacaoInexistente() {
        when(movimentacaoRepository.existsById(99L)).thenReturn(false);

        assertThatThrownBy(() -> movimentacaoService.excluir(99L))
                .isInstanceOf(RecursoNaoEncontradoException.class);
    }

    @Test
    void deveExcluirMovimentacaoExistente() {
        when(movimentacaoRepository.existsById(10L)).thenReturn(true);

        movimentacaoService.excluir(10L);

        verify(movimentacaoRepository).deleteById(10L);
    }

    @Test
    void deveLancar400QuandoDataInicioMaiorQueDataFim() {
        assertThatThrownBy(() -> movimentacaoService.listar(
                LocalDate.of(2026, 12, 31),
                LocalDate.of(2026, 12, 1),
                null,
                null,
                PageRequest.of(0, 20)))
                .isInstanceOf(PeriodoInvalidoException.class);
    }

    @Test
    @SuppressWarnings("unchecked")
    void deveListarComOrdenacaoPadraoDeterministicaQuandoNaoInformada() {
        Categoria salario = criarCategoria(1L, "Salário", TipoMovimentacao.ENTRADA);
        Movimentacao mov = new Movimentacao(
                "Salário", new BigDecimal("5000.00"), TipoMovimentacao.ENTRADA, LocalDate.of(2026, 12, 5), salario);
        ReflectionTestUtils.setField(mov, "id", 1L);

        when(movimentacaoRepository.findAll(any(Specification.class), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(mov)));

        Page<MovimentacaoResponse> pagina = movimentacaoService.listar(
                LocalDate.of(2026, 12, 1),
                LocalDate.of(2026, 12, 31),
                TipoMovimentacao.ENTRADA,
                1L,
                PageRequest.of(0, 20));

        assertThat(pagina.getTotalElements()).isEqualTo(1);
        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        verify(movimentacaoRepository).findAll(any(Specification.class), pageableCaptor.capture());
        assertThat(pageableCaptor.getValue().getSort().getOrderFor("dataMovimentacao")).isNotNull();
        assertThat(pageableCaptor.getValue().getSort().getOrderFor("id")).isNotNull();
    }

    private Categoria criarCategoria(Long id, String nome, TipoMovimentacao tipo) {
        Categoria categoria = new Categoria(nome, tipo);
        ReflectionTestUtils.setField(categoria, "id", id);
        return categoria;
    }
}
