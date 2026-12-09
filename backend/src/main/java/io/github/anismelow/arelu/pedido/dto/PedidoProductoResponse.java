package io.github.anismelow.arelu.pedido.dto;

import java.math.BigDecimal;

import io.github.anismelow.arelu.pedido.model.PedidoProducto;
import io.github.anismelow.arelu.producto.model.Producto;
import io.github.anismelow.arelu.producto.model.UnidadVenta;

public record PedidoProductoResponse(
        Long productoId,
        String nombre,
        UnidadVenta unidadVenta,
        int cantidad,
        String saborBizcocho,
        String relleno,
        String decoracion,
        BigDecimal costeIngredientes
) {
    public static PedidoProductoResponse from(PedidoProducto linea) {
        Producto producto = linea.getProducto();
        return new PedidoProductoResponse(producto.getId(), producto.getNombre(), producto.getUnidadVenta(),
                linea.getCantidad(), linea.getSaborBizcocho(), linea.getRelleno(), linea.getDecoracion(),
                linea.getCosteIngredientes());
    }
}
