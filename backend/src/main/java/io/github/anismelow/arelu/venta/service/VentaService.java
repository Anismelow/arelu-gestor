package io.github.anismelow.arelu.venta.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.Objects;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.anismelow.arelu.pedido.model.EstadoPedido;
import io.github.anismelow.arelu.shared.exception.ReglaNegocioException;
import io.github.anismelow.arelu.venta.dto.ResumenVentasResponse;
import io.github.anismelow.arelu.venta.dto.TotalesVentas;
import io.github.anismelow.arelu.venta.repository.VentaRepository;
import lombok.RequiredArgsConstructor;

/**
 * Una venta es un pedido ENTREGADO. Se cuenta por su fecha de entrega (el día que se cobra),
 * no por el día en que se apuntó.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class VentaService {

    private final VentaRepository ventaRepository;

    public ResumenVentasResponse resumen(LocalDate desde, LocalDate hasta) {
        // COMPROBAR
        if (desde.isAfter(hasta)) {
            throw new ReglaNegocioException("La fecha de inicio no puede ser posterior a la de fin");
        }

        // EJECUTAR: los totales, sumados en PostgreSQL
        TotalesVentas totales = ventaRepository.totales(EstadoPedido.ENTREGADO, desde, hasta);
        long pedidos = totales.pedidos();
        // Sin pedidos en el rango, SUM devuelve null: aquí se convierte en 0
        BigDecimal vendido = Objects.requireNonNullElse(totales.vendido(), BigDecimal.ZERO);
        BigDecimal coste = Objects.requireNonNullElse(totales.coste(), BigDecimal.ZERO);
        BigDecimal ticketMedio = pedidos == 0
                ? BigDecimal.ZERO
                : vendido.divide(BigDecimal.valueOf(pedidos), 2, RoundingMode.HALF_UP);

        return new ResumenVentasResponse(
                desde,
                hasta,
                pedidos,
                ventaRepository.countByEstadoAndFechaEntregaBetween(EstadoPedido.CANCELADO, desde, hasta),
                vendido,
                coste,
                vendido.subtract(coste),
                ticketMedio,
                ventaRepository.porMes(EstadoPedido.ENTREGADO, desde, hasta),
                ventaRepository.porProducto(EstadoPedido.ENTREGADO, desde, hasta));
    }
}
