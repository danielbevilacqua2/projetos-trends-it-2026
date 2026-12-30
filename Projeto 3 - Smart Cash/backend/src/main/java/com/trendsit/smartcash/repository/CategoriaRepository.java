package com.trendsit.smartcash.repository;

import com.trendsit.smartcash.domain.Categoria;
import com.trendsit.smartcash.domain.TipoMovimentacao;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoriaRepository extends JpaRepository<Categoria, Long> {

    List<Categoria> findAllByOrderByTipoAscNomeAsc();

    List<Categoria> findByTipoOrderByNomeAsc(TipoMovimentacao tipo);
}
