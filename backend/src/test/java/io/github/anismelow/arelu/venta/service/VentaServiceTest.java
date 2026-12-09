package io.github.anismelow.arelu.venta.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import io.github.anismelow.arelu.pedido.model.EstadoPedido;
import io.github.anismelow.arelu.shared.exception.ReglaNegocioException;
import io.github.anismelow.arelu.venta.dto.ResumenVentasResponse;
import io.github.anismelow.arelu.venta.dto.TotalesVentas;
import io.github.anismelow.arelu.venta.repository.VentaRepository;

@ExtendWith(MockitoExtension.class)
class VentaServiceTest {

    private static final LocalDate DESDE = LocalDate.of(2026, 12, 1);
    private static final LocalDate HASTA = LocalDate.of(2026, 12, 31);

    @Mock
    private VentaRepository ventaRepository;

    @InjectMocks
    private VentaService ventaService;

    private void simularMes(TotalesVentas totales, long cancelados) {
        when(ventaRepository.totales(EstadoPedido.ENTREGADO, DESDE, HASTA)).thenReturn(totales);
        when(ventaRepository.countByEstadoAndFechaEntregaBetween(EstadoPedido.CANCELADO, DESDE, HASTA))
                .thenReturn(cancelados);
        when(ventaRepository.porMes(EstadoPedido.ENTREGADO, DESDE, HASTA)).thenReturn(List.of());
        when(ventaRepository.porProducto(EstadoPedido.ENTREGADO, DESDE, HASTA)).thenReturn(List.of());
    }

    @Test
    void calculaElBeneficioYLoQueSeCobraDeMedia() {
        // PREPARAR: 3 pedidos entregados por 200 €, que costaron 125 €; 1 cancelado
        simularMes(new TotalesVentas(3L, new BigDecimal("200.00"), new BigDecimal("125.00")), 1L);

        // EJECUTAR
        ResumenVentasResponse resumen = ventaService.resumen(DESDE, HASTA);

        // COMPROBAR
        assertThat(resumen.pedidosEntregados()).isEqualTo(3);
        assertThat(resumen.pedidosCancelados()).isEqualTo(1);
        assertThat(resumen.vendido()).isEqualByComparingTo("200.00");
        assertThat(resumen.beneficio()).isEqualByComparingTo("75.00");
        assertThat(resumen.ticketMedio()).isEqualByComparingTo("66.67");   // 200 / 3, redondeado
    }

    @Test
    void sinVentasTodoEsCeroYNoDividePorCero() {
        // SUM de nada es NULL: el servicio lo tiene que convertir en 0
        simularMes(new TotalesVentas(0L, null, null), 0L);

        ResumenVentasResponse resumen = ventaService.resumen(DESDE, HASTA);

        assertThat(resumen.vendido()).isEqualByComparingTo("0");
        assertThat(resumen.beneficio()).isEqualByComparingTo("0");
        assertThat(resumen.ticketMedio()).isEqualByComparingTo("0");
    }

    @Test
    void unRangoAlRevesSeRechazaSinConsultarNada() {
        assertThatThrownBy(() -> ventaService.resumen(HASTA, DESDE))
                .isInstanceOf(ReglaNegocioException.class);

        verifyNoInteractions(ventaRepository);
    }
}
