package io.github.anismelow.arelu.receta.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import io.github.anismelow.arelu.receta.dto.RecetaRequest;
import io.github.anismelow.arelu.receta.dto.RecetaResponse;
import io.github.anismelow.arelu.receta.service.RecetaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/recetas")
@RequiredArgsConstructor
public class RecetaController {

    private final RecetaService recetaService;

    @GetMapping
    public List<RecetaResponse> listar() {
        return recetaService.listar();
    }

    @GetMapping("/{id}")
    public RecetaResponse obtener(@PathVariable("id") Long id) {
        return recetaService.obtener(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RecetaResponse crear(@Valid @RequestBody RecetaRequest request) {
        return recetaService.crear(request);
    }

    /** PUT: se manda la receta ENTERA (nombre, producto y todas sus líneas). */
    @PutMapping("/{id}")
    public RecetaResponse actualizar(@PathVariable("id") Long id, @Valid @RequestBody RecetaRequest request) {
        return recetaService.actualizar(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> borrar(@PathVariable("id") Long id) {
        recetaService.borrar(id);
        return ResponseEntity.noContent().build();
    }
}
