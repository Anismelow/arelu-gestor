package io.github.anismelow.arelu.producto.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import io.github.anismelow.arelu.producto.dto.ProductoRequest;
import io.github.anismelow.arelu.producto.dto.ProductoResponse;
import io.github.anismelow.arelu.producto.dto.RenombrarProductoRequest;
import io.github.anismelow.arelu.producto.service.ProductoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/productos")
@RequiredArgsConstructor
public class ProductoController {

    private final ProductoService productoService;

    @GetMapping
    public List<ProductoResponse> listar() {
        return productoService.listar();
    }

    @PostMapping()
    @ResponseStatus(HttpStatus.CREATED)
    public ProductoResponse crear(@Valid @RequestBody ProductoRequest request) {
        return productoService.crear(request);
    }

    @PatchMapping("/{id}/desactivar")
    public ResponseEntity<Void> desactivar(@PathVariable("id") Long id) {
        productoService.desactivar(id);
        return ResponseEntity.noContent().build();

    }

    @PatchMapping("/{id}")
    public ProductoResponse renombrar(@PathVariable("id") Long id, @RequestBody @Valid RenombrarProductoRequest request) {
        return productoService.renombrar(id, request);
    }

    @PatchMapping("/{id}/activar")
    public ResponseEntity<Void> activar(@PathVariable("id") Long id) {
        productoService.activar(id);
        return ResponseEntity.noContent().build();
    }

}
