package io.github.anismelow.arelu.pedido.repository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import io.github.anismelow.arelu.pedido.model.DatosPedido;
import io.github.anismelow.arelu.pedido.model.Desglose;
import io.github.anismelow.arelu.pedido.model.EstadoPedido;
import io.github.anismelow.arelu.pedido.model.Pedido;
import io.github.anismelow.arelu.producto.model.Producto;
import io.github.anismelow.arelu.producto.model.UnidadVenta;
import io.github.anismelow.arelu.producto.repository.ProductoRepository;
import jakarta.persistence.EntityManager;

@SpringBootTest
@Transactional
class PedidoRepositoryTest {

    private static final Desglose DESGLOSE = new Desglose(new BigDecimal("20.00"), new BigDecimal("5.00"),
            new BigDecimal("2.00"), new BigDecimal("12.50"), new BigDecimal("25.00"), new BigDecimal("50.00"),
            new BigDecimal("26.00"), new BigDecimal("63.00"));

    @Autowired
    private PedidoRepository pedidoRepository;

    @Autowired
    private ProductoRepository productoRepository;

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private Pedido pedido(String cliente, LocalDate fechaEntrega, Producto producto) {
        Pedido pedido = new Pedido(new DatosPedido(cliente, null, fechaEntrega, null, null,
                new BigDecimal("65.00"), null), DESGLOSE, Instant.parse("2026-12-04T12:00:00Z"));
        pedido.anadirProducto(producto, 20, "Chocolate", null, null, new BigDecimal("20.00"));
        return pedido;
    }

    @Test
    void guardaElPedidoConSusProductosYSuDesglose() {
        // PREPARAR + EJECUTAR
        Producto tarta = productoRepository.save(new Producto("Tarta Pedido Zeta", UnidadVenta.PERSONAS));
        Long id = pedidoRepository.saveAndFlush(pedido("Cliente Zeta", LocalDate.of(2026, 12, 12), tarta)).getId();
        entityManager.clear();

        // COMPROBAR: leído DE POSTGRESQL, con el @Embeddable y los productos
        Pedido leido = pedidoRepository.findConProductosById(id).orElseThrow();
        assertThat(leido.getEstado()).isEqualTo(EstadoPedido.PENDIENTE);
        assertThat(leido.getDesglose().getCosteTotal()).isEqualByComparingTo("50.00");
        assertThat(leido.getProductos()).hasSize(1);
        assertThat(leido.getProductos().get(0).getProducto().getNombre()).isEqualTo("Tarta Pedido Zeta");
    }

    @Test
    void devuelveLosPedidosDeUnEstadoEnElOrdenPedido() {
        // PREPARAR: el del día 20 se guarda ANTES que el del día 10
        Producto tarta = productoRepository.save(new Producto("Tarta Orden Zeta", UnidadVenta.PERSONAS));
        pedidoRepository.save(pedido("Zeta Lejano", LocalDate.of(2099, 1, 20), tarta));
        pedidoRepository.save(pedido("Zeta Cercano", LocalDate.of(2099, 1, 10), tarta));
        entityManager.flush();

        // EJECUTAR
        List<String> clientes = pedidoRepository
                .findByEstado(EstadoPedido.PENDIENTE, Sort.by(Sort.Direction.ASC, "fechaEntrega", "id")).stream()
                .map(Pedido::getClienteNombre)
                .filter(nombre -> nombre.startsWith("Zeta "))   // la BD de desarrollo puede tener pedidos reales
                .toList();

        // COMPROBAR: manda la fecha, no el orden en que se guardaron
        assertThat(clientes).containsExactly("Zeta Cercano", "Zeta Lejano");
    }

    @Test
    void laBaseDeDatosNoAceptaUnAnticipoMayorQueElPrecio() {
        // La entidad ya lo impide; el CHECK de la V8 es la última barrera (SQL a mano, otra app...)
        assertThatThrownBy(() -> jdbcTemplate.update("""
                INSERT INTO pedido (cliente_nombre, fecha_entrega, estado, total_ingredientes, total_conceptos,
                    horas, precio_hora, mano_de_obra, coste_total, margen_porcentaje, precio_sugerido,
                    precio_final, anticipo, creado_en)
                VALUES ('Zeta', DATE '2026-12-12', 'PENDIENTE', 0, 0, 0, 0, 0, 0, 0, 0, 65.00, 70.00, now())
                """))
                .isInstanceOf(DataIntegrityViolationException.class);
    }
}
