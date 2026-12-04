package io.github.anismelow.arelu.configuracion.controller;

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

import io.github.anismelow.arelu.configuracion.dto.ConceptoPorDefectoRequest;
import io.github.anismelow.arelu.configuracion.dto.ConceptoPorDefectoResponse;
import io.github.anismelow.arelu.configuracion.service.ConceptoPorDefectoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/conceptos-por-defecto")
@RequiredArgsConstructor
public class ConceptoPorDefectoController {

    private final ConceptoPorDefectoService conceptoPorDefectoService;

    @GetMapping
    public List<ConceptoPorDefectoResponse> listar() {
        return conceptoPorDefectoService.listar();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ConceptoPorDefectoResponse crear(@Valid @RequestBody ConceptoPorDefectoRequest request) {
        return conceptoPorDefectoService.crear(request);
    }

    @PutMapping("/{id}")
    public ConceptoPorDefectoResponse actualizar(@PathVariable("id") Long id, @Valid @RequestBody ConceptoPorDefectoRequest request) {
        return conceptoPorDefectoService.actualizar(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> borrar(@PathVariable("id") Long id) {
        conceptoPorDefectoService.borrar(id);
        return ResponseEntity.noContent().build();
    }
}