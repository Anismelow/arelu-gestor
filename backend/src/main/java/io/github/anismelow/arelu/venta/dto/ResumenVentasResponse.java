package io.github.anismelow.arelu.venta.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Lo vendido entre dos fechas: cuenta los pedidos ENTREGADOS, por su fecha de entrega. */
public record ResumenVentasResponse(
        LocalDate desde,
        LocalDate hasta,
        long pedidosEntregados,
        long pedidosCancelados,
        BigDecimal vendido,
        BigDecimal coste,
        BigDecimal beneficio,
        /** Lo que se cobra de media por pedido. */
        BigDecimal ticketMedio,
        List<VentasDelMes> porMes,
        List<VentasDelProducto> porProducto
) {
}
