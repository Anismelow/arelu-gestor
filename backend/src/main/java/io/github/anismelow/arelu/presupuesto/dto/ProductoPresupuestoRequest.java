package io.github.anismelow.arelu.presupuesto.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

/** Un producto del presupuesto ("tarta para 20 personas") con lo que se gasta en él. */
public record ProductoPresupuestoRequest(
        @NotNull(message = "El producto es obligatorio")
        Long productoId,

        /** Personas o unidades. Opcional al calcular (el coste sale de los ingredientes). */
        @Positive(message = "La cantidad debe ser mayor que 0")
        @Max(value = 100000, message = "La cantidad es demasiado grande")
        Integer cantidad,

        @NotNull(message = "La lista de ingredientes es obligatoria (puede ir vacía)")
        @Valid // sin esto, las reglas de cada línea se ignorarían
        List<LineaIngredienteRequest> ingredientes
) {
}
