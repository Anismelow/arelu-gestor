package io.github.anismelow.arelu.pedido.model;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Lo que se puede cambiar de un pedido después de crearlo: el cliente, la entrega y el precio acordado.
 * Los costes (Desglose) y los productos no: son lo que se calculó ese día.
 * Agruparlo evita un constructor con 9 parámetros y que crear y editar apliquen reglas distintas.
 */
public record DatosPedido(
        String clienteNombre,
        String clienteTelefono,
        LocalDate fechaEntrega,
        String lugarEntrega,
        String notas,
        BigDecimal precioFinal,
        BigDecimal anticipo
) {
}
