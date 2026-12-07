package io.github.anismelow.arelu.receta.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record RecetaRequest(
        @NotBlank(message = "El nombre es obligatorio")
        @Size(max = 100, message = "El nombre no puede superar los 100 caracteres")
        String nombre,

        @NotNull(message = "El producto es obligatorio")
        Long productoId,

        @NotNull(message = "Indica para cuántas personas o unidades sale")
        @Positive(message = "Debe salir para 1 o más")
        @Max(value = 100000, message = "El número es demasiado grande")
        Integer rendimiento,

        @NotEmpty(message = "Añade al menos un ingrediente")
        @Valid
        List<RecetaIngredienteRequest> ingredientes
) {
}
