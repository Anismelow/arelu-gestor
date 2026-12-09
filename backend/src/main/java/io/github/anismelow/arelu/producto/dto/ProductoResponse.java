package io.github.anismelow.arelu.producto.dto;

import io.github.anismelow.arelu.producto.model.Producto;
import io.github.anismelow.arelu.producto.model.UnidadVenta;

public record ProductoResponse(
        Long id,
        String nombre,
        UnidadVenta unidadVenta,
        boolean activo

) {
    public static ProductoResponse from (Producto producto){
        return new ProductoResponse(
            producto.getId(),
            producto.getNombre(),
            producto.getUnidadVenta(),
            producto.isActivo()
        );
    }

}
