package io.github.anismelow.arelu.presupuesto.dto;

import java.math.BigDecimal;
import java.util.List;

import io.github.anismelow.arelu.producto.model.UnidadVenta;

/** Lo que cuestan los ingredientes de un producto, y por persona o unidad si se sabe la cantidad. */
public record ProductoPresupuestoResponse(
        Long productoId,
        String nombre,
        UnidadVenta unidadVenta,
        Integer cantidad,
        List<LineaIngredienteResponse> ingredientes,
        BigDecimal subtotal,
        BigDecimal costePorUnidad
) {
}
