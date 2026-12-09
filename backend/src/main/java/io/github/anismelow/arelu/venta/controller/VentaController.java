package io.github.anismelow.arelu.venta.controller;

import java.time.LocalDate;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import io.github.anismelow.arelu.venta.dto.ResumenVentasResponse;
import io.github.anismelow.arelu.venta.service.VentaService;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/ventas")
@RequiredArgsConstructor
public class VentaController {

    private final VentaService ventaService;

    /**
     * GET /api/ventas/resumen?desde=2026-12-01&hasta=2026-12-31 (las dos fechas incluidas).
     * ISO.DATE: sin él, Spring intentaría leer la fecha con el formato del idioma del servidor.
     */
    @GetMapping("/resumen")
    public ResumenVentasResponse resumen(
            @RequestParam("desde") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam("hasta") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta) {
        return ventaService.resumen(desde, hasta);
    }
}
