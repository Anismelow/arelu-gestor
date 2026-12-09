package io.github.anismelow.arelu.receta.dto;

import java.math.BigDecimal;

import io.github.anismelow.arelu.materiaprima.model.UnidadMedida;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

/** "250 g de mantequilla". */
public record RecetaIngredienteRequest(
        @NotNull(message = "El ingrediente es obligatorio")
        Long ingredienteId,

        @NotNull(message = "La cantidad es obligatoria")
        @Positive(message = "La cantidad debe ser mayor que 0")
        @Digits(integer = 7, fraction = 3, message = "La cantidad admite hasta 7 enteros y 3 decimales")
        BigDecimal cantidad,

        @NotNull(message = "La unidad es obligatoria")
        UnidadMedida unidad
) {
}
