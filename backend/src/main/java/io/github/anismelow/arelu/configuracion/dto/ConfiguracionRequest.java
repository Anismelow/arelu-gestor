package io.github.anismelow.arelu.configuracion.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

public record ConfiguracionRequest(
        @NotNull(message = "El precio por hora es obligatorio")
        @PositiveOrZero(message = "El precio por hora no puede ser negativo")
        @Digits(integer = 8, fraction = 2, message = "El precio por hora admite hasta 8 enteros y 2 decimales")
        BigDecimal precioHora,

        @NotNull(message = "El margen es obligatorio")
        @PositiveOrZero(message = "El margen no puede ser negativo")
        @Digits(integer = 3, fraction = 2, message = "El margen admite hasta 3 enteros y 2 decimales")
        BigDecimal margenPorcentaje
) {
}