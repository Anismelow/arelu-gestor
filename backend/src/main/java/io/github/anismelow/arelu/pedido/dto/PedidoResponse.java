package io.github.anismelow.arelu.pedido.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import io.github.anismelow.arelu.pedido.model.Desglose;
import io.github.anismelow.arelu.pedido.model.EstadoPedido;
import io.github.anismelow.arelu.pedido.model.Pedido;

public record PedidoResponse(
        Long id,
        String clienteNombre,
        String clienteTelefono,
        LocalDate fechaEntrega,
        String lugarEntrega,
        String notas,
        EstadoPedido estado,
        List<PedidoProductoResponse> productos,
        // El desglose de la calculadora ese día
        BigDecimal totalIngredientes,
        BigDecimal totalConceptos,
        BigDecimal horas,
        BigDecimal precioHora,
        BigDecimal manoDeObra,
        BigDecimal costeTotal,
        BigDecimal margenPorcentaje,
        BigDecimal precioSugerido,
        // Lo acordado y lo que sale de ello
        BigDecimal precioFinal,
        BigDecimal anticipo,
        BigDecimal pendienteDeCobro,
        BigDecimal beneficio,
        Instant creadoEn
) {
    public static PedidoResponse from(Pedido pedido) {
        Desglose desglose = pedido.getDesglose();
        return new PedidoResponse(
                pedido.getId(),
                pedido.getClienteNombre(),
                pedido.getClienteTelefono(),
                pedido.getFechaEntrega(),
                pedido.getLugarEntrega(),
                pedido.getNotas(),
                pedido.getEstado(),
                pedido.getProductos().stream().map(PedidoProductoResponse::from).toList(),
                desglose.getTotalIngredientes(),
                desglose.getTotalConceptos(),
                desglose.getHoras(),
                desglose.getPrecioHora(),
                desglose.getManoDeObra(),
                desglose.getCosteTotal(),
                desglose.getMargenPorcentaje(),
                desglose.getPrecioSugerido(),
                pedido.getPrecioFinal(),
                pedido.getAnticipo(),
                pedido.pendienteDeCobro(),
                pedido.beneficio(),
                pedido.getCreadoEn());
    }
}
