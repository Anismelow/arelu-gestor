package io.github.anismelow.arelu.venta.repository;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import io.github.anismelow.arelu.pedido.model.DatosPedido;
import io.github.anismelow.arelu.pedido.model.Desglose;
import io.github.anismelow.arelu.pedido.model.EstadoPedido;
import io.github.anismelow.arelu.pedido.model.Pedido;
import io.github.anismelow.arelu.pedido.repository.PedidoRepository;
import io.github.anismelow.arelu.producto.model.Producto;
import io.github.anismelow.arelu.producto.model.UnidadVenta;
import io.github.anismelow.arelu.producto.repository.ProductoRepository;
import io.github.anismelow.arelu.venta.dto.TotalesVentas;
import io.github.anismelow.arelu.venta.dto.VentasDelMes;
import io.github.anismelow.arelu.venta.dto.VentasDelProducto;
import jakarta.persistence.EntityManager;

/**
 * Las consultas del informe contra PostgreSQL de verdad: un SUM o un GROUP BY mal escrito solo se ve aquí.
 * Todo en el año 2099 para no mezclarse con los pedidos reales de la BD de desarrollo.
 */
@SpringBootTest
@Transactional
class VentaRepositoryTest {

    private static final LocalDate DESDE = LocalDate.of(2099, 1, 1);
    private static final LocalDate HASTA = LocalDate.of(2099, 2, 28);

    @Autowired
    private VentaRepository ventaRepository;

    @Autowired
    private PedidoRepository pedidoRepository;

    @Autowired
    private ProductoRepository productoRepository;

    @Autowired
    private EntityManager entityManager;

    private Producto tarta;
    private Producto galletas;

    /** Un pedido de 2099 que costó 'coste' y se vendió por 'precio', en el estado indicado. */
    private void pedido(LocalDate fecha, String precio, String coste, EstadoPedido estado, Producto... productos) {
        Desglose desglose = new Desglose(BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO,
                BigDecimal.ZERO, new BigDecimal(coste), BigDecimal.ZERO, new BigDecimal(precio));
        Pedido pedido = new Pedido(new DatosPedido("Zeta", null, fecha, null, null, new BigDecimal(precio), null),
                desglose, Instant.parse("2026-12-07T10:00:00Z"));
        for (Producto producto : productos) {
            pedido.anadirProducto(producto, 10, null, null, null, BigDecimal.ONE);
        }
        if (estado == EstadoPedido.ENTREGADO) {
            pedido.entregar();
        } else if (estado == EstadoPedido.CANCELADO) {
            pedido.cancelar();
        }
        pedidoRepository.save(pedido);
    }

    @BeforeEach
    void prepararPedidos() {
        tarta = productoRepository.save(new Producto("Tarta Venta Zeta", UnidadVenta.PERSONAS));
        galletas = productoRepository.save(new Producto("Galletas Venta Zeta", UnidadVenta.UNIDADES));

        // Enero: 2 entregados (uno con tarta Y galletas). Febrero: 1 entregado
        pedido(LocalDate.of(2099, 1, 10), "60.00", "40.00", EstadoPedido.ENTREGADO, tarta, galletas);
        pedido(LocalDate.of(2099, 1, 20), "40.00", "25.00", EstadoPedido.ENTREGADO, tarta);
        pedido(LocalDate.of(2099, 2, 5), "100.00", "60.00", EstadoPedido.ENTREGADO, tarta);
        // Estos NO son ventas: uno cancelado, uno pendiente y uno entregado fuera del rango
        pedido(LocalDate.of(2099, 1, 15), "999.00", "1.00", EstadoPedido.CANCELADO, tarta);
        pedido(LocalDate.of(2099, 1, 16), "999.00", "1.00", EstadoPedido.PENDIENTE, tarta);
        pedido(LocalDate.of(2099, 3, 1), "999.00", "1.00", EstadoPedido.ENTREGADO, tarta);

        entityManager.flush();
        entityManager.clear();
    }

    @Test
    void sumaSoloLosEntregadosDelRango() {
        TotalesVentas totales = ventaRepository.totales(EstadoPedido.ENTREGADO, DESDE, HASTA);

        assertThat(totales.pedidos()).isEqualTo(3);
        assertThat(totales.vendido()).isEqualByComparingTo("200.00");
        assertThat(totales.coste()).isEqualByComparingTo("125.00");
        assertThat(ventaRepository.countByEstadoAndFechaEntregaBetween(EstadoPedido.CANCELADO, DESDE, HASTA))
                .isEqualTo(1);
    }

    @Test
    void agrupaPorMesEnOrden() {
        List<VentasDelMes> meses = ventaRepository.porMes(EstadoPedido.ENTREGADO, DESDE, HASTA);

        assertThat(meses).hasSize(2);
        assertThat(meses.get(0).mes()).isEqualTo(1);
        assertThat(meses.get(0).pedidos()).isEqualTo(2);
        assertThat(meses.get(0).vendido()).isEqualByComparingTo("100.00");
        assertThat(meses.get(0).beneficio()).isEqualByComparingTo("35.00");   // 100 − 65
        assertThat(meses.get(1).mes()).isEqualTo(2);
        assertThat(meses.get(1).beneficio()).isEqualByComparingTo("40.00");
    }

    @Test
    void cuentaCadaProductoUnaVezPorPedido() {
        List<VentasDelProducto> productos = ventaRepository.porProducto(EstadoPedido.ENTREGADO, DESDE, HASTA);

        // La tarta está en 3 pedidos (30 personas); las galletas en 1. Primero la que más se vende
        assertThat(productos).extracting(VentasDelProducto::nombre)
                .containsExactly("Tarta Venta Zeta", "Galletas Venta Zeta");
        assertThat(productos.get(0).pedidos()).isEqualTo(3);
        assertThat(productos.get(0).cantidad()).isEqualTo(30);
    }

    @Test
    void sinPedidosLasSumasVienenANull() {
        TotalesVentas totales = ventaRepository.totales(EstadoPedido.ENTREGADO,
                LocalDate.of(2098, 1, 1), LocalDate.of(2098, 12, 31));

        // Por eso el servicio las convierte en 0
        assertThat(totales.pedidos()).isZero();
        assertThat(totales.vendido()).isNull();
    }
}
