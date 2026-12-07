package io.github.anismelow.arelu.venta.dto;

import java.math.BigDecimal;

/**
 * Lo que devuelve la consulta de totales (una "proyección": no es una entidad, es el resultado de un SELECT).
 * Las sumas vienen a null si no hay ningún pedido en el rango: SUM de nada es NULL en SQL.
 */
public record TotalesVentas(Long pedidos, BigDecimal vendido, BigDecimal coste) {
}
