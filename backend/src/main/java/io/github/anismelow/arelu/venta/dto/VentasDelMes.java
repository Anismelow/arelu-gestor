package io.github.anismelow.arelu.venta.dto;

import java.math.BigDecimal;

/** Una fila por mes: "diciembre de 2026, 5 pedidos, 320 € vendidos, 120 € de beneficio". */
public record VentasDelMes(Integer anio, Integer mes, Long pedidos, BigDecimal vendido, BigDecimal beneficio) {
}
