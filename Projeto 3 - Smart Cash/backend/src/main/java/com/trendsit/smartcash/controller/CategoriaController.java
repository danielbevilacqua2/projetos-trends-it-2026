package com.trendsit.smartcash.controller;

import com.trendsit.smartcash.domain.TipoMovimentacao;
import com.trendsit.smartcash.dto.CategoriaResponse;
import com.trendsit.smartcash.service.CategoriaService;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/categorias")
public class CategoriaController {

    private final CategoriaService categoriaService;

    public CategoriaController(CategoriaService categoriaService) {
        this.categoriaService = categoriaService;
    }

    @GetMapping
    public ResponseEntity<List<CategoriaResponse>> listar(
            @RequestParam(required = false) TipoMovimentacao tipo) {
        return ResponseEntity.ok(categoriaService.listar(tipo));
    }
}
