package io.github.anismelow.arelu.venta.repository;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import io.github.anismelow.arelu.pedido.model.EstadoPedido;
import io.github.anismelow.arelu.pedido.model.Pedido;
import io.github.anismelow.arelu.venta.dto.TotalesVentas;
import io.github.anismelow.arelu.venta.dto.VentasDelMes;
import io.github.anismelow.arelu.venta.dto.VentasDelProducto;

/**
 * Repositorio de SOLO LECTURA sobre los pedidos, para el informe.
 * Extiende Repository (vacío) y no JpaRepository: así no tiene save ni delete; el informe no puede cambiar nada.
 * Todo se suma EN LA BASE DE DATOS (SUM, COUNT, GROUP BY): viajan unas pocas filas, no todos los pedidos.
 * Todas filtran por estado + fecha_entrega: es justo el índice ix_pedido_estado_fecha_entrega de la V8.
 */
public interface VentaRepository extends Repository<Pedido, Long> {

    /** "select new": cada fila se convierte directamente en un TotalesVentas. */
    @Query("""
            select new io.github.anismelow.arelu.venta.dto.TotalesVentas(
                count(p), sum(p.precioFinal), sum(p.desglose.costeTotal))
            from Pedido p
            where p.estado = :estado and p.fechaEntrega between :desde and :hasta
            """)
    TotalesVentas totales(@Param("estado") EstadoPedido estado,
                          @Param("desde") LocalDate desde,
                          @Param("hasta") LocalDate hasta);

    @Query("""
            select new io.github.anismelow.arelu.venta.dto.VentasDelMes(
                extract(year from p.fechaEntrega), extract(month from p.fechaEntrega),
                count(p), sum(p.precioFinal), sum(p.precioFinal) - sum(p.desglose.costeTotal))
            from Pedido p
            where p.estado = :estado and p.fechaEntrega between :desde and :hasta
            group by extract(year from p.fechaEntrega), extract(month from p.fechaEntrega)
            order by extract(year from p.fechaEntrega), extract(month from p.fechaEntrega)
            """)
    List<VentasDelMes> porMes(@Param("estado") EstadoPedido estado,
                              @Param("desde") LocalDate desde,
                              @Param("hasta") LocalDate hasta);

    /** count(distinct p): un pedido con dos tartas cuenta como UN pedido de tarta. */
    @Query("""
            select new io.github.anismelow.arelu.venta.dto.VentasDelProducto(
                pr.nombre, pr.unidadVenta, count(distinct p), sum(linea.cantidad))
            from Pedido p
                join p.productos linea
                join linea.producto pr
            where p.estado = :estado and p.fechaEntrega between :desde and :hasta
            group by pr.id, pr.nombre, pr.unidadVenta
            order by count(distinct p) desc, pr.nombre
            """)
    List<VentasDelProducto> porProducto(@Param("estado") EstadoPedido estado,
                                        @Param("desde") LocalDate desde,
                                        @Param("hasta") LocalDate hasta);

    /** Consulta derivada del nombre: SELECT COUNT(*) ... WHERE estado = ? AND fecha_entrega BETWEEN ? AND ? */
    long countByEstadoAndFechaEntregaBetween(EstadoPedido estado, LocalDate desde, LocalDate hasta);
}
