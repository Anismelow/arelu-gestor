package io.github.anismelow.arelu.pedido.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;

import io.github.anismelow.arelu.pedido.dto.CrearPedidoRequest;
import io.github.anismelow.arelu.pedido.dto.DetalleProductoRequest;
import io.github.anismelow.arelu.pedido.dto.PedidoResponse;
import io.github.anismelow.arelu.pedido.model.EstadoPedido;
import io.github.anismelow.arelu.pedido.model.Pedido;
import io.github.anismelow.arelu.pedido.repository.PedidoRepository;
import io.github.anismelow.arelu.presupuesto.dto.PresupuestoRequest;
import io.github.anismelow.arelu.presupuesto.dto.PresupuestoResponse;
import io.github.anismelow.arelu.presupuesto.dto.ProductoPresupuestoRequest;
import io.github.anismelow.arelu.presupuesto.dto.ProductoPresupuestoResponse;
import io.github.anismelow.arelu.presupuesto.service.PresupuestoService;
import io.github.anismelow.arelu.producto.model.Producto;
import io.github.anismelow.arelu.producto.model.UnidadVenta;
import io.github.anismelow.arelu.producto.service.ProductoService;
import io.github.anismelow.arelu.shared.exception.ReglaNegocioException;

@ExtendWith(MockitoExtension.class)
class PedidoServiceTest {

    private static final Instant AHORA = Instant.parse("2026-12-04T12:00:00Z");

    /** Lo que pide la calculadora: una tarta para 20 (los ingredientes dan igual: el cálculo está simulado). */
    private static final PresupuestoRequest PRESUPUESTO = new PresupuestoRequest(
            List.of(new ProductoPresupuestoRequest(1L, 20, List.of())), List.of(), new BigDecimal("2"), null, null);

    @Mock
    private PedidoRepository pedidoRepository;

    @Mock
    private PresupuestoService presupuestoService;

    @Mock
    private ProductoService productoService;

    private PedidoService pedidoService;

    @BeforeEach
    void prepararServicio() {
        // El reloj no es un mock: es un reloj parado, así "ahora" siempre es AHORA
        pedidoService = new PedidoService(pedidoRepository, presupuestoService, productoService,
                Clock.fixed(AHORA, ZoneOffset.UTC));
    }

    /** El resultado de la calculadora: coste 32,20 y precio sugerido 41,86 (los del test de PresupuestoService). */
    private static PresupuestoResponse calculado(Integer cantidad) {
        ProductoPresupuestoResponse tarta = new ProductoPresupuestoResponse(1L, "Tarta", UnidadVenta.PERSONAS,
                cantidad, List.of(), new BigDecimal("7.20"), null);
        return new PresupuestoResponse(List.of(tarta), new BigDecimal("7.20"), new BigDecimal("5.00"),
                new BigDecimal("12.20"), new BigDecimal("2"), new BigDecimal("10.00"), new BigDecimal("20.00"),
                new BigDecimal("32.20"), new BigDecimal("30.00"), new BigDecimal("9.66"), new BigDecimal("41.86"));
    }

    private static CrearPedidoRequest request(BigDecimal precioFinal, PresupuestoRequest presupuesto,
                                              List<DetalleProductoRequest> detalles) {
        return new CrearPedidoRequest(" Maite ", "  ", LocalDate.of(2026, 12, 12), "Lekeitio", null,
                precioFinal, new BigDecimal("20.00"), presupuesto, detalles);
    }

    private static final List<DetalleProductoRequest> DETALLES =
            List.of(new DetalleProductoRequest("Chocolate", "  ", "Topper Happy Birthday"));

    @Test
    void crearRecalculaEnElServidorYCongelaElDesglose() {
        // PREPARAR
        when(presupuestoService.calcular(PRESUPUESTO)).thenReturn(calculado(20));
        when(productoService.buscarPorId(1L)).thenReturn(new Producto("Tarta", UnidadVenta.PERSONAS));
        when(pedidoRepository.save(any(Pedido.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        // EJECUTAR: sin precio final → se usa el sugerido
        PedidoResponse pedido = pedidoService.crear(request(null, PRESUPUESTO, DETALLES));

        // COMPROBAR: datos limpios, estado, fecha del reloj y la foto del cálculo
        assertThat(pedido.clienteNombre()).isEqualTo("Maite");
        assertThat(pedido.clienteTelefono()).isNull();                       // "  " → null
        assertThat(pedido.estado()).isEqualTo(EstadoPedido.PENDIENTE);
        assertThat(pedido.creadoEn()).isEqualTo(AHORA);
        assertThat(pedido.costeTotal()).isEqualByComparingTo("32.20");
        assertThat(pedido.precioFinal()).isEqualByComparingTo("41.86");
        assertThat(pedido.pendienteDeCobro()).isEqualByComparingTo("21.86"); // 41,86 − 20 de anticipo

        // Y cada producto con su cantidad, sus detalles y lo que costaron sus ingredientes
        assertThat(pedido.productos()).hasSize(1);
        assertThat(pedido.productos().get(0).cantidad()).isEqualTo(20);
        assertThat(pedido.productos().get(0).saborBizcocho()).isEqualTo("Chocolate");
        assertThat(pedido.productos().get(0).relleno()).isNull();
        assertThat(pedido.productos().get(0).costeIngredientes()).isEqualByComparingTo("7.20");
    }

    @Test
    void crearRespetaElPrecioAcordadoAunqueNoSeaElSugerido() {
        when(presupuestoService.calcular(PRESUPUESTO)).thenReturn(calculado(20));
        when(productoService.buscarPorId(1L)).thenReturn(new Producto("Tarta", UnidadVenta.PERSONAS));
        when(pedidoRepository.save(any(Pedido.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        PedidoResponse pedido = pedidoService.crear(request(new BigDecimal("65.00"), PRESUPUESTO, DETALLES));

        assertThat(pedido.precioSugerido()).isEqualByComparingTo("41.86");
        assertThat(pedido.precioFinal()).isEqualByComparingTo("65.00");
        assertThat(pedido.beneficio()).isEqualByComparingTo("32.80");      // 65 − 32,20
    }

    @Test
    void unPedidoSinProductosNiSiquieraSeCalcula() {
        PresupuestoRequest vacio = new PresupuestoRequest(List.of(), List.of(), BigDecimal.ONE, null, null);

        assertThatThrownBy(() -> pedidoService.crear(request(null, vacio, List.of())))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessageContaining("al menos un producto");

        verifyNoInteractions(presupuestoService, pedidoRepository);
    }

    @Test
    void cadaProductoNecesitaSusDetalles() {
        assertThatThrownBy(() -> pedidoService.crear(request(null, PRESUPUESTO, List.of())))
                .isInstanceOf(ReglaNegocioException.class);

        verifyNoInteractions(presupuestoService, pedidoRepository);
    }

    @Test
    void unProductoSinCantidadSeRechaza() {
        // Para calcular no hace falta saber para cuántos es; para un pedido, sí
        when(presupuestoService.calcular(PRESUPUESTO)).thenReturn(calculado(null));

        assertThatThrownBy(() -> pedidoService.crear(request(null, PRESUPUESTO, DETALLES)))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessageContaining("Tarta");

        verify(pedidoRepository, never()).save(any());
    }

    @Test
    void losPendientesSalenDelMasUrgenteAlMasLejanoYLosDemasAlReves() {
        when(pedidoRepository.findByEstado(any(), any())).thenReturn(List.of());

        pedidoService.listar(EstadoPedido.PENDIENTE);
        pedidoService.listar(EstadoPedido.ENTREGADO);

        verify(pedidoRepository).findByEstado(EstadoPedido.PENDIENTE, Sort.by(Sort.Direction.ASC, "fechaEntrega", "id"));
        verify(pedidoRepository).findByEstado(EstadoPedido.ENTREGADO, Sort.by(Sort.Direction.DESC, "fechaEntrega", "id"));
    }
}
