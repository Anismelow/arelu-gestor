package io.github.anismelow.arelu.configuracion.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record ConceptoPorDefectoRequest(
     @NotBlank (message = "El nombre es obligatorio")                   
        @Size(max = 100, message = "El nombre no puede superar los 100 caracteres")
        String nombre,

        @NotNull (message = "El importe es obligatorio")                  
        @PositiveOrZero(message = "El importe no puede ser negativo")
        @Digits(integer = 8, fraction = 2, message = "El importe admite hasta 8 enteros y 2 decimales")
        BigDecimal importe

) {

}
 