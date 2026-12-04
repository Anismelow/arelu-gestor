package io.github.anismelow.arelu.configuracion.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import io.github.anismelow.arelu.configuracion.dto.ConceptoPorDefectoRequest;
import io.github.anismelow.arelu.configuracion.dto.ConceptoPorDefectoResponse;
import io.github.anismelow.arelu.configuracion.model.ConceptoPorDefecto;
import io.github.anismelow.arelu.configuracion.repository.ConceptoPorDefectoRepository;
import io.github.anismelow.arelu.shared.exception.ConflictoException;
import io.github.anismelow.arelu.shared.exception.RecursoNoEncontradoException;

@ExtendWith(MockitoExtension.class)
class ConceptoPorDefectoServiceTest {

    @Mock
    private ConceptoPorDefectoRepository conceptoPorDefectoRepository;

    @InjectMocks
    private ConceptoPorDefectoService conceptoPorDefectoService;

    @Test
    void creaElConceptoQuitandoLosEspacios() {
        // PREPARAR: el nombre LIMPIO no existe; save devuelve lo que recibe
        when(conceptoPorDefectoRepository.existePorNombre("Luz")).thenReturn(false);
        when(conceptoPorDefectoRepository.save(any(ConceptoPorDefecto.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        // EJECUTAR: crear con espacios a los lados
        ConceptoPorDefectoResponse respuesta = conceptoPorDefectoService.crear(
                new ConceptoPorDefectoRequest("  Luz  ", new BigDecimal("1.50")));

        // COMPROBAR
        assertThat(respuesta.nombre()).isEqualTo("Luz");
        assertThat(respuesta.importe()).isEqualByComparingTo("1.50");
    }

    @Test
    void noCreaUnConceptoRepetido() {
        // PREPARAR: "Luz" ya existe
        when(conceptoPorDefectoRepository.existePorNombre("Luz")).thenReturn(true);

        // EJECUTAR + COMPROBAR
        assertThatThrownBy(() -> conceptoPorDefectoService.crear(new ConceptoPorDefectoRequest("Luz", new BigDecimal("1.50"))))
                .isInstanceOf(ConflictoException.class);

        // COMPROBAR: nunca se guardó
        verify(conceptoPorDefectoRepository, never()).save(any());
    }

    @Test
    void actualizaElNombreYElImporteQuitandoLosEspacios() {
        // PREPARAR: el concepto 3 es "Luz" a 1.50; ningún OTRO se llama "Electricidad"
        ConceptoPorDefecto luz = new ConceptoPorDefecto("Luz", new BigDecimal("1.50"));
        when(conceptoPorDefectoRepository.findById(3L)).thenReturn(Optional.of(luz));
        when(conceptoPorDefectoRepository.existePorNombreEnOtro("Electricidad", 3L)).thenReturn(false);

        // EJECUTAR: renombrar (con espacios) y subir el importe
        conceptoPorDefectoService.actualizar(3L,
                new ConceptoPorDefectoRequest("  Electricidad  ", new BigDecimal("1.80")));

        // COMPROBAR: el MISMO objeto ha cambiado (dirty checking)
        assertThat(luz.getNombre()).isEqualTo("Electricidad");
        assertThat(luz.getImporte()).isEqualByComparingTo("1.80");
    }

    @Test
    void noActualizaSiOtroConceptoYaTieneEseNombre() {
        // PREPARAR: el 3 es "Luz"; OTRO concepto ya se llama "Agua"
        ConceptoPorDefecto luz = new ConceptoPorDefecto("Luz", new BigDecimal("1.50"));
        when(conceptoPorDefectoRepository.findById(3L)).thenReturn(Optional.of(luz));
        when(conceptoPorDefectoRepository.existePorNombreEnOtro("Agua", 3L)).thenReturn(true);

        // EJECUTAR + COMPROBAR
        assertThatThrownBy(() -> conceptoPorDefectoService.actualizar(3L,
                new ConceptoPorDefectoRequest("Agua", new BigDecimal("1.80"))))
                .isInstanceOf(ConflictoException.class);

        // COMPROBAR: la luz NO ha cambiado (se comprueba ANTES de cambiar)
        assertThat(luz.getNombre()).isEqualTo("Luz");
    }

    @Test
    void borraElConcepto() {
        // PREPARAR
        ConceptoPorDefecto agua = new ConceptoPorDefecto("Agua", new BigDecimal("0.30"));
        when(conceptoPorDefectoRepository.findById(5L)).thenReturn(Optional.of(agua));

        // EJECUTAR
        conceptoPorDefectoService.borrar(5L);

        // COMPROBAR: se pidió borrar ESE concepto
        verify(conceptoPorDefectoRepository).delete(agua);
    }

    @Test
    void lanzaNoEncontradoAlBorrarUnoQueNoExiste() {
        // PREPARAR
        when(conceptoPorDefectoRepository.findById(99L)).thenReturn(Optional.empty());

        // EJECUTAR + COMPROBAR
        assertThatThrownBy(() -> conceptoPorDefectoService.borrar(99L))
                .isInstanceOf(RecursoNoEncontradoException.class);

        // COMPROBAR: no se borró nada
        verify(conceptoPorDefectoRepository, never()).delete(any());
    }
}