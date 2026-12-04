package io.github.anismelow.arelu.presupuesto.dto;

import java.math.BigDecimal;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

public record PresupuestoRequest(
        @NotNull(message = "La lista de productos es obligatoria (puede ir vacía)")
        @Valid
        List<ProductoPresupuestoRequest> productos,

        @NotNull(message = "La lista de gastos es obligatoria (puede ir vacía)")
        @Valid
        List<LineaConceptoRequest> conceptos,

        @NotNull(message = "Las horas son obligatorias")
        @PositiveOrZero(message = "Las horas no pueden ser negativas")
        @Digits(integer = 3, fraction = 2, message = "Las horas admiten hasta 3 enteros y 2 decimales")
        BigDecimal horas,

        /** Opcional: si no viene, se usa el de la configuración. */
        @PositiveOrZero(message = "El precio por hora no puede ser negativo")
        @Digits(integer = 8, fraction = 2, message = "El precio por hora admite hasta 8 enteros y 2 decimales")
        BigDecimal precioHora,

        /** Opcional: si no viene, se usa el de la configuración. */
        @PositiveOrZero(message = "El margen no puede ser negativo")
        @Digits(integer = 3, fraction = 2, message = "El margen admite hasta 3 enteros y 2 decimales")
        BigDecimal margenPorcentaje
) {
}
