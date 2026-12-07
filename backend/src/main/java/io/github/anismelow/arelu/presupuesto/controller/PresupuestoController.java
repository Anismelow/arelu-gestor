package io.github.anismelow.arelu.presupuesto.controller;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.github.anismelow.arelu.presupuesto.dto.PresupuestoRequest;
import io.github.anismelow.arelu.presupuesto.dto.PresupuestoResponse;
import io.github.anismelow.arelu.presupuesto.service.PresupuestoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/presupuestos")
@RequiredArgsConstructor
public class PresupuestoController {

    private final PresupuestoService presupuestoService;

    /**
     * El botón "Calcular": devuelve el desglose y el precio sugerido. No guarda nada.
     * POST porque lleva un cuerpo grande; 200 (y no 201) porque no se crea nada.
     */
    @PostMapping("/calcular")
    public PresupuestoResponse calcular(@Valid @RequestBody PresupuestoRequest request) {
        return presupuestoService.calcular(request);
    }
}
