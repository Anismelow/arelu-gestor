package io.github.anismelow.arelu.pedido.model;

/** PENDIENTE → ENTREGADO (pasa a ser una venta) o → CANCELADO (queda registrado, no se borra). */
public enum EstadoPedido {
    PENDIENTE,
    ENTREGADO,
    CANCELADO
}
