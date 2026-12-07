package io.github.anismelow.arelu.pedido.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import io.github.anismelow.arelu.presupuesto.dto.PresupuestoRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

/**
 * Crear un pedido = los datos del cliente + EL MISMO presupuesto que mandó la calculadora.
 * El servidor lo vuelve a calcular: no se fía de importes que lleguen del navegador.
 */
public record CrearPedidoRequest(
        @NotBlank(message = "El nombre del cliente es obligatorio")
        @Size(max = 100, message = "El nombre no puede superar los 100 caracteres")
        String clienteNombre,

        @Size(max = 30, message = "El teléfono no puede superar los 30 caracteres")
        String clienteTelefono,

        /** Sin @FutureOrPresent a propósito: así se pueden apuntar pedidos antiguos. */
        @NotNull(message = "La fecha de entrega es obligatoria")
        LocalDate fechaEntrega,

        @Size(max = 100, message = "El lugar no puede superar los 100 caracteres")
        String lugarEntrega,

        @Size(max = 500, message = "Las notas no pueden superar los 500 caracteres")
        String notas,

        /** Opcional: si no viene, el precio sugerido. Si viene, manda (63 sugerido, 65 acordado). */
        @Positive(message = "El precio final tiene que ser mayor que 0")
        @Digits(integer = 8, fraction = 2, message = "El precio admite hasta 8 enteros y 2 decimales")
        BigDecimal precioFinal,

        @PositiveOrZero(message = "El anticipo no puede ser negativo")
        @Digits(integer = 8, fraction = 2, message = "El anticipo admite hasta 8 enteros y 2 decimales")
        BigDecimal anticipo,

        @NotNull(message = "Falta el presupuesto")
        @Valid
        PresupuestoRequest presupuesto,

        /** En el MISMO orden que presupuesto.productos: detalles[0] es del primer producto. */
        @NotNull(message = "Faltan los detalles de los productos")
        @Valid
        List<DetalleProductoRequest> detalles
) {
}
