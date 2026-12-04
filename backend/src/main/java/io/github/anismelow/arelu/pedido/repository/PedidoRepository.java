package io.github.anismelow.arelu.pedido.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import io.github.anismelow.arelu.pedido.model.EstadoPedido;
import io.github.anismelow.arelu.pedido.model.Pedido;

public interface PedidoRepository extends JpaRepository<Pedido, Long> {

    /**
     * Los pedidos de un estado con sus productos, en UNA consulta (índice estado + fecha_entrega de la V8).
     * Sort como parámetro: el servicio decide el orden (los pendientes, el más urgente primero).
     */
    @EntityGraph(attributePaths = {"productos", "productos.producto"})
    List<Pedido> findByEstado(EstadoPedido estado, Sort orden);

    @EntityGraph(attributePaths = {"productos", "productos.producto"})
    Optional<Pedido> findConProductosById(Long id);
}
