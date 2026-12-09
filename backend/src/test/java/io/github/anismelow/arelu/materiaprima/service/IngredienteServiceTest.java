package io.github.anismelow.arelu.materiaprima.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import io.github.anismelow.arelu.materiaprima.dto.IngredienteRequest;
import io.github.anismelow.arelu.materiaprima.dto.IngredienteResponse;
import io.github.anismelow.arelu.materiaprima.model.Ingrediente;
import io.github.anismelow.arelu.materiaprima.model.TipoMedida;
import io.github.anismelow.arelu.materiaprima.repository.CompraRepository;
import io.github.anismelow.arelu.materiaprima.repository.IngredienteRepository;
import io.github.anismelow.arelu.shared.exception.ConflictoException;
import io.github.anismelow.arelu.shared.exception.ReglaNegocioException;

@ExtendWith(MockitoExtension.class)
class IngredienteServiceTest {

    @Mock
    private IngredienteRepository ingredienteRepository;

    @Mock
    private CompraRepository compraRepository;

    @InjectMocks
    private IngredienteService ingredienteService;

    @Test
    void creaElIngredienteQuitandoLosEspacios() {
        when(ingredienteRepository.existsByNombreIgnoreCase("Harina")).thenReturn(false);
        when(ingredienteRepository.save(any(Ingrediente.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        IngredienteResponse respuesta = ingredienteService.crear(new IngredienteRequest("  Harina  ", TipoMedida.PESO));

        assertThat(respuesta.nombre()).isEqualTo("Harina");
        assertThat(respuesta.tipoMedida()).isEqualTo(TipoMedida.PESO);
    }

    @Test
    void noCreaUnIngredienteRepetido() {
        when(ingredienteRepository.existsByNombreIgnoreCase("Harina")).thenReturn(true);

        assertThatThrownBy(() -> ingredienteService.crear(new IngredienteRequest("Harina", TipoMedida.PESO)))
                .isInstanceOf(ConflictoException.class);

        verify(ingredienteRepository, never()).save(any());
    }

    @Test
    void cambiaElNombreQuitandoLosEspacios() {
        Ingrediente harina = new Ingrediente("Harrina", TipoMedida.PESO);
        when(ingredienteRepository.findById(1L)).thenReturn(Optional.of(harina));
        when(ingredienteRepository.existePorNombreEnOtro("Harina", 1L)).thenReturn(false);

        ingredienteService.actualizar(1L, new IngredienteRequest("  Harina  ", TipoMedida.PESO));

        assertThat(harina.getNombre()).isEqualTo("Harina");
    }

    @Test
    void noCambiaLaMedidaSiYaTieneCompras() {
        Ingrediente harina = new Ingrediente("Harina", TipoMedida.PESO);
        when(ingredienteRepository.findById(1L)).thenReturn(Optional.of(harina));
        when(ingredienteRepository.existePorNombreEnOtro("Harina", 1L)).thenReturn(false);
        when(compraRepository.existsByIngredienteId(1L)).thenReturn(true);

        assertThatThrownBy(() -> ingredienteService.actualizar(1L, new IngredienteRequest("Harina", TipoMedida.VOLUMEN)))
                .isInstanceOf(ReglaNegocioException.class);

        assertThat(harina.getTipoMedida()).isEqualTo(TipoMedida.PESO);
    }

    @Test
    void borraUnIngredienteSinCompras() {
        Ingrediente harrina = new Ingrediente("Harrina", TipoMedida.PESO);
        when(ingredienteRepository.findById(1L)).thenReturn(Optional.of(harrina));
        when(compraRepository.existsByIngredienteId(1L)).thenReturn(false);

        ingredienteService.borrar(1L);

        verify(ingredienteRepository).delete(harrina);
    }

    @Test
    void noBorraUnIngredienteConCompras() {
        Ingrediente harina = new Ingrediente("Harina", TipoMedida.PESO);
        when(ingredienteRepository.findById(1L)).thenReturn(Optional.of(harina));
        when(compraRepository.existsByIngredienteId(1L)).thenReturn(true);

        assertThatThrownBy(() -> ingredienteService.borrar(1L)).isInstanceOf(ConflictoException.class);

        verify(ingredienteRepository, never()).delete(any());
    }

    @Test
    void retiraElIngrediente() {
        Ingrediente harina = new Ingrediente("Harina", TipoMedida.PESO);
        when(ingredienteRepository.findById(1L)).thenReturn(Optional.of(harina));

        ingredienteService.desactivar(1L);

        assertThat(harina.isActivo()).isFalse();
    }
}
