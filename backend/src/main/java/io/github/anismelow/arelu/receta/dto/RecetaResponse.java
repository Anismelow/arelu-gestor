package io.github.anismelow.arelu.receta.dto;

import java.util.List;

import io.github.anismelow.arelu.producto.model.Producto;
import io.github.anismelow.arelu.producto.model.UnidadVenta;
import io.github.anismelow.arelu.receta.model.Receta;

public record RecetaResponse(
        Long id,
        String nombre,
        Long productoId,
        String productoNombre,
        UnidadVenta unidadVenta,
        int rendimiento,
        List<RecetaIngredienteResponse> ingredientes
) {
    public static RecetaResponse from(Receta receta) {
        Producto producto = receta.getProducto();
        return new RecetaResponse(
                receta.getId(),
                receta.getNombre(),
                producto.getId(),
                producto.getNombre(),
                producto.getUnidadVenta(),
                receta.getRendimiento(),
                receta.getIngredientes().stream().map(RecetaIngredienteResponse::from).toList());
    }
}
