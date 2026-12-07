package io.github.anismelow.arelu.pedido.model;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

import org.junit.jupiter.api.Test;

import io.github.anismelow.arelu.shared.exception.ReglaNegocioException;

/** La entidad sola, sin Spring ni Mockito: las reglas de los estados y del dinero. */
class PedidoTest {

    private static final Desglose DESGLOSE = new Desglose(new BigDecimal("20.00"), new BigDecimal("5.00"),
            new BigDecimal("2.00"), new BigDecimal("12.50"), new BigDecimal("25.00"), new BigDecimal("50.00"),
            new BigDecimal("26.00"), new BigDecimal("63.00"));

    private static DatosPedido datos(String precioFinal, String anticipo) {
        return new DatosPedido("Maite", "600 000 000", LocalDate.of(2026, 12, 12), "Lekeitio", null,
                new BigDecimal(precioFinal), anticipo == null ? null : new BigDecimal(anticipo));
    }

    private static Pedido pedido(String precioFinal, String anticipo) {
        return new Pedido(datos(precioFinal, anticipo), DESGLOSE, Instant.parse("2026-12-04T12:00:00Z"));
    }

    @Test
    void unPedidoNuevoEstaPendienteYSabeLoQueFaltaPorCobrarYLoQueSeGana() {
        // Sugerido 63, acordado 65, con 20 € de anticipo; costó 50
        Pedido pedido = pedido("65.00", "20.00");

        assertThat(pedido.getEstado()).isEqualTo(EstadoPedido.PENDIENTE);
        assertThat(pedido.pendienteDeCobro()).isEqualByComparingTo("45.00");
        assertThat(pedido.beneficio()).isEqualByComparingTo("15.00");   // con el precio ACORDADO
    }

    @Test
    void sinAnticipoQuedaTodoPorCobrar() {
        assertThat(pedido("65.00", null).pendienteDeCobro()).isEqualByComparingTo("65.00");
    }

    @Test
    void elAnticipoNoPuedeSerMayorQueElPrecio() {
        assertThatThrownBy(() -> pedido("65.00", "70.00"))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessageContaining("anticipo");
    }

    @Test
    void sePuedeCorregirElPrecioAcordado() {
        Pedido pedido = pedido("63.00", null);

        pedido.actualizar(datos("65.00", null));

        assertThat(pedido.getPrecioFinal()).isEqualByComparingTo("65.00");
        // El desglose NO cambia: es la foto del día en que se calculó
        assertThat(pedido.getDesglose().getPrecioSugerido()).isEqualByComparingTo("63.00");
    }

    @Test
    void noSePuedeEntregarUnPedidoCancelado() {
        Pedido pedido = pedido("65.00", null);
        pedido.cancelar();

        assertThatThrownBy(pedido::entregar).isInstanceOf(ReglaNegocioException.class);
        assertThat(pedido.getEstado()).isEqualTo(EstadoPedido.CANCELADO);
    }

    @Test
    void noSePuedeCancelarNiEditarSegunElEstado() {
        Pedido entregado = pedido("65.00", null);
        entregado.entregar();
        assertThatThrownBy(entregado::cancelar).isInstanceOf(ReglaNegocioException.class);

        Pedido cancelado = pedido("65.00", null);
        cancelado.cancelar();
        assertThatThrownBy(() -> cancelado.actualizar(datos("70.00", null)))
                .isInstanceOf(ReglaNegocioException.class);
    }
}
