package io.github.anismelow.arelu.configuracion.dto;

import java.math.BigDecimal;

import io.github.anismelow.arelu.configuracion.model.Configuracion;

public record ConfiguracionResponse(BigDecimal precioHora, BigDecimal margenPorcentaje) {

    public static ConfiguracionResponse from(Configuracion configuracion) {
        return new ConfiguracionResponse(
                configuracion.getPrecioHora(),
                configuracion.getMargenPorcentaje()
        );
    }
}