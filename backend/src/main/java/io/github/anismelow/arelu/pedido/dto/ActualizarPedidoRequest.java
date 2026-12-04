package io.github.anismelow.arelu.pedido.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

/** Lo que se puede corregir de un pedido ya creado. Aquí el precio final es obligatorio: es un PUT. */
public record ActualizarPedidoRequest(
        @NotBlank(message = "El nombre del cliente es obligatorio")
        @Size(max = 100, message = "El nombre no puede superar los 100 caracteres")
        String clienteNombre,

        @Size(max = 30, message = "El teléfono no puede superar los 30 caracteres")
        String clienteTelefono,

        @NotNull(message = "La fecha de entrega es obligatoria")
        LocalDate fechaEntrega,

        @Size(max = 100, message = "El lugar no puede superar los 100 caracteres")
        String lugarEntrega,

        @Size(max = 500, message = "Las notas no pueden superar los 500 caracteres")
        String notas,

        @NotNull(message = "El precio final es obligatorio")
        @Positive(message = "El precio final tiene que ser mayor que 0")
        @Digits(integer = 8, fraction = 2, message = "El precio admite hasta 8 enteros y 2 decimales")
        BigDecimal precioFinal,

        @PositiveOrZero(message = "El anticipo no puede ser negativo")
        @Digits(integer = 8, fraction = 2, message = "El anticipo admite hasta 8 enteros y 2 decimales")
        BigDecimal anticipo
) {
}
