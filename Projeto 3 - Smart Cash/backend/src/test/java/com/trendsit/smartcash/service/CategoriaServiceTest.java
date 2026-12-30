package com.trendsit.smartcash.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.trendsit.smartcash.domain.Categoria;
import com.trendsit.smartcash.domain.TipoMovimentacao;
import com.trendsit.smartcash.dto.CategoriaResponse;
import com.trendsit.smartcash.repository.CategoriaRepository;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class CategoriaServiceTest {

    @Mock
    private CategoriaRepository categoriaRepository;

    @InjectMocks
    private CategoriaService categoriaService;

    @Test
    void deveListarTodasAsCategoriasQuandoTipoForNulo() {
        Categoria salario = criarCategoria(1L, "Salário", TipoMovimentacao.ENTRADA);
        Categoria alimentacao = criarCategoria(5L, "Alimentação", TipoMovimentacao.SAIDA);
        when(categoriaRepository.findAllByOrderByTipoAscNomeAsc()).thenReturn(List.of(salario, alimentacao));

        List<CategoriaResponse> resultado = categoriaService.listar(null);

        assertThat(resultado).hasSize(2);
        assertThat(resultado.get(0).nome()).isEqualTo("Salário");
        assertThat(resultado.get(1).nome()).isEqualTo("Alimentação");
        verify(categoriaRepository).findAllByOrderByTipoAscNomeAsc();
    }

    @Test
    void deveFiltrarCategoriasPorTipo() {
        Categoria moradia = criarCategoria(6L, "Moradia", TipoMovimentacao.SAIDA);
        when(categoriaRepository.findByTipoOrderByNomeAsc(TipoMovimentacao.SAIDA)).thenReturn(List.of(moradia));

        List<CategoriaResponse> resultado = categoriaService.listar(TipoMovimentacao.SAIDA);

        assertThat(resultado).hasSize(1);
        assertThat(resultado.getFirst().tipo()).isEqualTo(TipoMovimentacao.SAIDA);
        verify(categoriaRepository).findByTipoOrderByNomeAsc(TipoMovimentacao.SAIDA);
    }

    private Categoria criarCategoria(Long id, String nome, TipoMovimentacao tipo) {
        Categoria categoria = new Categoria(nome, tipo);
        ReflectionTestUtils.setField(categoria, "id", id);
        return categoria;
    }
}
