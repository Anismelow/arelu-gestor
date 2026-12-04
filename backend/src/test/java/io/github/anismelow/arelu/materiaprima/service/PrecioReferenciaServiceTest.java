package io.github.anismelow.arelu.materiaprima.service;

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

import io.github.anismelow.arelu.materiaprima.model.Compra;
import io.github.anismelow.arelu.materiaprima.model.Ingrediente;
import io.github.anismelow.arelu.materiaprima.model.TipoMedida;
import io.github.anismelow.arelu.materiaprima.model.UnidadMedida;
import io.github.anismelow.arelu.materiaprima.repository.CompraRepository;
import io.github.anismelow.arelu.shared.exception.ReglaNegocioException;

@ExtendWith(MockitoExtension.class)
class PrecioReferenciaServiceTest {

    @Mock
    private IngredienteService ingredienteService;

    @Mock
    private CompraRepository compraRepository;

    @InjectMocks
    private PrecioReferenciaService precioReferenciaService;

    private final Ingrediente harina = new Ingrediente("Harina", TipoMedida.PESO);

    @Test
    void usaElPrecioMasCaroDeLasUltimasCompras() {
        when(ingredienteService.buscarPorId(1L)).thenReturn(harina);
        when(compraRepository.findTop3ByIngredienteIdOrderByFechaDescIdDesc(1L)).thenReturn(List.of(
                compraDeHarina("5", "4.80"),    // 0,00096 €/g
                compraDeHarina("1", "1.15"),    // 0,00115 €/g ← la más cara
                compraDeHarina("25", "19.75"))); // 0,00079 €/g

        assertThat(precioReferenciaService.de(1L).precioPorUnidadBase()).isEqualByComparingTo("0.00115");
    }

    @Test
    void lanzaErrorSiNoHayCompras() {
        when(ingredienteService.buscarPorId(1L)).thenReturn(harina);
        when(compraRepository.findTop3ByIngredienteIdOrderByFechaDescIdDesc(1L)).thenReturn(List.of());

        assertThatThrownBy(() -> precioReferenciaService.de(1L)).isInstanceOf(ReglaNegocioException.class);
    }

    @Test
    void noPresupuestaUnIngredienteRetirado() {
        harina.desactivar();
        when(ingredienteService.buscarPorId(1L)).thenReturn(harina);

        assertThatThrownBy(() -> precioReferenciaService.de(1L)).isInstanceOf(ReglaNegocioException.class);

        // Ni siquiera llega a mirar las compras
        verifyNoInteractions(compraRepository);
    }

    private Compra compraDeHarina(String kilos, String euros) {
        return new Compra(harina, null, LocalDate.of(2026, 12, 1),
                new BigDecimal(kilos), UnidadMedida.KILOGRAMO, new BigDecimal(euros));
    }
}
