package io.github.anismelow.arelu.receta.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import io.github.anismelow.arelu.materiaprima.model.Ingrediente;
import io.github.anismelow.arelu.materiaprima.model.TipoMedida;
import io.github.anismelow.arelu.materiaprima.model.UnidadMedida;
import io.github.anismelow.arelu.materiaprima.service.IngredienteService;
import io.github.anismelow.arelu.producto.model.Producto;
import io.github.anismelow.arelu.producto.model.UnidadVenta;
import io.github.anismelow.arelu.producto.service.ProductoService;
import io.github.anismelow.arelu.receta.dto.RecetaIngredienteRequest;
import io.github.anismelow.arelu.receta.dto.RecetaIngredienteResponse;
import io.github.anismelow.arelu.receta.dto.RecetaRequest;
import io.github.anismelow.arelu.receta.dto.RecetaResponse;
import io.github.anismelow.arelu.receta.model.Receta;
import io.github.anismelow.arelu.receta.repository.RecetaRepository;
import io.github.anismelow.arelu.shared.exception.ConflictoException;
import io.github.anismelow.arelu.shared.exception.ReglaNegocioException;

@ExtendWith(MockitoExtension.class)
class RecetaServiceTest {

    @Mock
    private RecetaRepository recetaRepository;

    @Mock
    private ProductoService productoService;

    @Mock
    private IngredienteService ingredienteService;

    @InjectMocks
    private RecetaService recetaService;

    private static RecetaIngredienteRequest linea(Long ingredienteId, String cantidad, UnidadMedida unidad) {
        return new RecetaIngredienteRequest(ingredienteId, new BigDecimal(cantidad), unidad);
    }

    private static RecetaRequest request(String nombre, RecetaIngredienteRequest... lineas) {
        return new RecetaRequest(nombre, 1L, 12, List.of(lineas));
    }

    @Test
    void crearGuardaLaRecetaConSusLineasEnOrden() {
        // PREPARAR
        when(recetaRepository.existePorNombre("Galletas red velvet")).thenReturn(false);
        when(productoService.buscarPorId(1L)).thenReturn(new Producto("Galletas New York", UnidadVenta.UNIDADES));
        when(ingredienteService.buscarPorId(1L)).thenReturn(new Ingrediente("Harina", TipoMedida.PESO));
        when(ingredienteService.buscarPorId(2L)).thenReturn(new Ingrediente("Huevos", TipoMedida.UNIDAD));
        when(recetaRepository.save(any(Receta.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        // EJECUTAR: con espacios de sobra en el nombre
        RecetaResponse receta = recetaService.crear(request("  Galletas red velvet  ",
                linea(1L, "300", UnidadMedida.GRAMO), linea(2L, "2", UnidadMedida.UNIDAD)));

        // COMPROBAR
        assertThat(receta.nombre()).isEqualTo("Galletas red velvet");
        assertThat(receta.productoNombre()).isEqualTo("Galletas New York");
        assertThat(receta.rendimiento()).isEqualTo(12);
        assertThat(receta.ingredientes()).extracting(RecetaIngredienteResponse::nombre)
                .containsExactly("Harina", "Huevos");
        assertThat(receta.ingredientes().get(0).cantidad()).isEqualByComparingTo("300");
    }

    @Test
    void crearRechazaUnNombreRepetido() {
        when(recetaRepository.existePorNombre("Alfajores")).thenReturn(true);

        assertThatThrownBy(() -> recetaService.crear(request("Alfajores", linea(1L, "300", UnidadMedida.GRAMO))))
                .isInstanceOf(ConflictoException.class);

        verify(recetaRepository, never()).save(any());
    }

    @Test
    void crearRechazaUnProductoRetirado() {
        // PREPARAR: un producto que ya no se vende
        Producto retirado = new Producto("Brownies", UnidadVenta.UNIDADES);
        retirado.desactivar();
        when(recetaRepository.existePorNombre("Brownies clásicos")).thenReturn(false);
        when(productoService.buscarPorId(1L)).thenReturn(retirado);

        // EJECUTAR + COMPROBAR
        assertThatThrownBy(() -> recetaService.crear(request("Brownies clásicos", linea(1L, "300", UnidadMedida.GRAMO))))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessageContaining("retirado");

        verify(recetaRepository, never()).save(any());
    }

    @Test
    void crearRechazaUnaUnidadQueNoEncajaConElIngrediente() {
        // PREPARAR: harina (va por peso) apuntada en litros
        when(recetaRepository.existePorNombre("Rollos de canela")).thenReturn(false);
        when(productoService.buscarPorId(1L)).thenReturn(new Producto("Rollos de canela", UnidadVenta.UNIDADES));
        when(ingredienteService.buscarPorId(1L)).thenReturn(new Ingrediente("Harina", TipoMedida.PESO));

        // EJECUTAR + COMPROBAR
        assertThatThrownBy(() -> recetaService.crear(request("Rollos de canela", linea(1L, "1", UnidadMedida.LITRO))))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessageContaining("no sirve");

        verify(recetaRepository, never()).save(any());
    }

    @Test
    void actualizarReemplazaTodasLasLineas() {
        // PREPARAR: una receta guardada con 2 líneas
        Producto galletas = new Producto("Galletas New York", UnidadVenta.UNIDADES);
        Ingrediente harina = new Ingrediente("Harina", TipoMedida.PESO);
        Receta guardada = new Receta("Galletas", galletas, 12);
        guardada.anadirIngrediente(harina, new BigDecimal("300"), UnidadMedida.GRAMO);
        guardada.anadirIngrediente(new Ingrediente("Huevos", TipoMedida.UNIDAD), new BigDecimal("2"), UnidadMedida.UNIDAD);

        when(recetaRepository.findConIngredientesById(1L)).thenReturn(Optional.of(guardada));
        when(recetaRepository.existePorNombreEnOtra("Galletas", 1L)).thenReturn(false);
        when(productoService.buscarPorId(1L)).thenReturn(galletas);
        when(ingredienteService.buscarPorId(1L)).thenReturn(harina);

        // EJECUTAR: ahora solo lleva 500 g de harina
        RecetaResponse receta = recetaService.actualizar(1L, request("Galletas", linea(1L, "500", UnidadMedida.GRAMO)));

        // COMPROBAR: queda UNA línea, la nueva (sin save: dirty checking)
        assertThat(receta.ingredientes()).hasSize(1);
        assertThat(receta.ingredientes().get(0).cantidad()).isEqualByComparingTo("500");
        verify(recetaRepository, never()).save(any());
    }

    @Test
    void actualizarRechazaElNombreDeOtraReceta() {
        Receta guardada = new Receta("Galletas", new Producto("Galletas New York", UnidadVenta.UNIDADES), 12);
        when(recetaRepository.findConIngredientesById(1L)).thenReturn(Optional.of(guardada));
        when(recetaRepository.existePorNombreEnOtra("Alfajores", 1L)).thenReturn(true);

        assertThatThrownBy(() -> recetaService.actualizar(1L, request("Alfajores", linea(1L, "300", UnidadMedida.GRAMO))))
                .isInstanceOf(ConflictoException.class);

        // El nombre se comprueba ANTES de tocar nada
        assertThat(guardada.getNombre()).isEqualTo("Galletas");
    }
}
