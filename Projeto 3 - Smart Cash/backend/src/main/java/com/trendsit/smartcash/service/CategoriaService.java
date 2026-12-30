package com.trendsit.smartcash.service;

import com.trendsit.smartcash.domain.Categoria;
import com.trendsit.smartcash.domain.TipoMovimentacao;
import com.trendsit.smartcash.dto.CategoriaResponse;
import com.trendsit.smartcash.repository.CategoriaRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CategoriaService {

    private final CategoriaRepository categoriaRepository;

    public CategoriaService(CategoriaRepository categoriaRepository) {
        this.categoriaRepository = categoriaRepository;
    }

    @Transactional(readOnly = true)
    public List<CategoriaResponse> listar(TipoMovimentacao tipo) {
        List<Categoria> categorias = (tipo == null)
                ? categoriaRepository.findAllByOrderByTipoAscNomeAsc()
                : categoriaRepository.findByTipoOrderByNomeAsc(tipo);

        return categorias.stream()
                .map(CategoriaResponse::from)
                .toList();
    }
}
