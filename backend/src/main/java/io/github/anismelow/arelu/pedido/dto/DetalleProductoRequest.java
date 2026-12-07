package io.github.anismelow.arelu.pedido.dto;

import jakarta.validation.constraints.Size;

/** Lo que el cliente pide de cada producto. Todo opcional: unas galletas no llevan relleno. */
public record DetalleProductoRequest(
        @Size(max = 100, message = "El sabor no puede superar los 100 caracteres")
        String saborBizcocho,

        @Size(max = 100, message = "El relleno no puede superar los 100 caracteres")
        String relleno,

        @Size(max = 255, message = "La decoración no puede superar los 255 caracteres")
        String decoracion
) {
}
