package io.github.anismelow.arelu.presupuesto.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import io.github.anismelow.arelu.configuracion.dto.ConfiguracionResponse;
import io.github.anismelow.arelu.configuracion.service.ConfiguracionService;
import io.github.anismelow.arelu.materiaprima.dto.PrecioReferencia;
import io.github.anismelow.arelu.materiaprima.model.TipoMedida;
import io.github.anismelow.arelu.materiaprima.model.UnidadMedida;
import io.github.anismelow.arelu.materiaprima.service.PrecioReferenciaService;
import io.github.anismelow.arelu.presupuesto.dto.LineaConceptoRequest;
import io.github.anismelow.arelu.presupuesto.dto.LineaIngredienteRequest;
import io.github.anismelow.arelu.presupuesto.dto.PresupuestoRequest;
import io.github.anismelow.arelu.presupuesto.dto.PresupuestoResponse;
import io.github.anismelow.arelu.presupuesto.dto.ProductoPresupuestoRequest;
import io.github.anismelow.arelu.producto.dto.ProductoResponse;
import io.github.anismelow.arelu.producto.model.UnidadVenta;
import io.github.anismelow.arelu.producto.service.ProductoService;
import io.github.anismelow.arelu.shared.exception.ReglaNegocioException;

@ExtendWith(MockitoExtension.class)
class PresupuestoServiceTest {

    private static final ConfiguracionResponse CONFIGURACION =
            new ConfiguracionResponse(new BigDecimal("10.00"), new BigDecimal("30.00"));
    private static final ProductoResponse TARTA = new ProductoResponse(1L, "Tarta", UnidadVenta.PERSONAS, true);
    private static final PrecioReferencia HARINA =
            new PrecioReferencia(1L, "Harina", TipoMedida.PESO, new BigDecimal("0.001200"));
    private static final PrecioReferencia CHOCOLATE =
            new PrecioReferencia(2L, "Chocolate", TipoMedida.PESO, new BigDecimal("0.016500"));

    @Mock
    private PrecioReferenciaService precioReferenciaService;

    @Mock
    private ProductoService productoService;

    @Mock
    private ConfiguracionService configuracionService;

    @InjectMocks
    private PresupuestoService presupuestoService;

    @Test
    void calculaElPrecioSugeridoConLaFormula() {
        // PREPARAR: harina a 0,0012 €/g y chocolate a 0,0165 €/g; 10 €/h y 30 % de la configuración
        when(configuracionService.obtener()).thenReturn(CONFIGURACION);
        when(productoService.obtener(1L)).thenReturn(TARTA);
        when(precioReferenciaService.de(1L)).thenReturn(HARINA);
        when(precioReferenciaService.de(2L)).thenReturn(CHOCOLATE);

        PresupuestoRequest request = new PresupuestoRequest(
                List.of(new ProductoPresupuestoRequest(1L, 20, List.of(
                        new LineaIngredienteRequest(1L, new BigDecimal("500"), UnidadMedida.GRAMO),
                        new LineaIngredienteRequest(2L, new BigDecimal("0.4"), UnidadMedida.KILOGRAMO)))),
                List.of(new LineaConceptoRequest("Caja", new BigDecimal("5.00"))),
                new BigDecimal("2"), null, null);

        // EJECUTAR
        PresupuestoResponse presupuesto = presupuestoService.calcular(request);

        // COMPROBAR: 500 g × 0,0012 = 0,60 y 400 g × 0,0165 = 6,60 → 7,20 (0,36 por persona)
        assertThat(presupuesto.productos().get(0).subtotal()).isEqualByComparingTo("7.20");
        assertThat(presupuesto.productos().get(0).costePorUnidad()).isEqualByComparingTo("0.36");
        assertThat(presupuesto.materiales()).isEqualByComparingTo("12.20");      // 7,20 + 5 de la caja
        assertThat(presupuesto.manoDeObra()).isEqualByComparingTo("20.00");      // 2 h × 10 €
        assertThat(presupuesto.costeTotal()).isEqualByComparingTo("32.20");
        assertThat(presupuesto.precioSugerido()).isEqualByComparingTo("41.86");  // 32,20 × 1,30
        assertThat(presupuesto.beneficio()).isEqualByComparingTo("9.66");
    }

    @Test
    void losValoresDeLaPeticionMandanSobreLaConfiguracion() {
        when(configuracionService.obtener()).thenReturn(CONFIGURACION);

        // Solo una hora a 12,50 € y sin margen (la tarta de la familia, a precio de coste)
        PresupuestoResponse presupuesto = presupuestoService.calcular(new PresupuestoRequest(
                List.of(), List.of(), BigDecimal.ONE, new BigDecimal("12.50"), BigDecimal.ZERO));

        assertThat(presupuesto.precioSugerido()).isEqualByComparingTo("12.50");
        assertThat(presupuesto.totalIngredientes()).isEqualByComparingTo("0.00");
    }

    @Test
    void buscaElPrecioDeCadaIngredienteUnaSolaVez() {
        when(configuracionService.obtener()).thenReturn(CONFIGURACION);
        when(productoService.obtener(1L)).thenReturn(TARTA);
        when(precioReferenciaService.de(1L)).thenReturn(HARINA);

        // La harina sale en DOS productos
        LineaIngredienteRequest harina = new LineaIngredienteRequest(1L, new BigDecimal("100"), UnidadMedida.GRAMO);
        presupuestoService.calcular(new PresupuestoRequest(
                List.of(new ProductoPresupuestoRequest(1L, null, List.of(harina)),
                        new ProductoPresupuestoRequest(1L, null, List.of(harina))),
                List.of(), BigDecimal.ZERO, null, null));

        verify(precioReferenciaService, times(1)).de(1L);
    }

    @Test
    void rechazaUnaUnidadQueNoSirveParaElIngrediente() {
        when(configuracionService.obtener()).thenReturn(CONFIGURACION);
        when(productoService.obtener(1L)).thenReturn(TARTA);
        when(precioReferenciaService.de(1L)).thenReturn(HARINA);

        PresupuestoRequest unLitroDeHarina = new PresupuestoRequest(
                List.of(new ProductoPresupuestoRequest(1L, null, List.of(
                        new LineaIngredienteRequest(1L, BigDecimal.ONE, UnidadMedida.LITRO)))),
                List.of(), BigDecimal.ZERO, null, null);

        assertThatThrownBy(() -> presupuestoService.calcular(unLitroDeHarina))
                .isInstanceOf(ReglaNegocioException.class);
    }
}
