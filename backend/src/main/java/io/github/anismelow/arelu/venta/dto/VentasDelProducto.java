package io.github.anismelow.arelu.venta.dto;

import io.github.anismelow.arelu.producto.model.UnidadVenta;

/**
 * Una fila por producto: "Tarta, en 4 pedidos, 80 personas".
 * Sin euros a propósito: el precio se acuerda por PEDIDO, no por producto,
 * así que repartirlo entre productos sería inventárselo.
 */
public record VentasDelProducto(String nombre, UnidadVenta unidadVenta, Long pedidos, Long cantidad) {
}
