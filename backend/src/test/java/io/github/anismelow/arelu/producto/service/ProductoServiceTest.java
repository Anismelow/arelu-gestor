package io.github.anismelow.arelu.producto.service;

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

import io.github.anismelow.arelu.producto.dto.ProductoRequest;
import io.github.anismelow.arelu.producto.dto.ProductoResponse;
import io.github.anismelow.arelu.producto.dto.RenombrarProductoRequest;
import io.github.anismelow.arelu.producto.model.Producto;
import io.github.anismelow.arelu.producto.model.UnidadVenta;
import io.github.anismelow.arelu.producto.repository.ProductoRepository;
import io.github.anismelow.arelu.shared.exception.ConflictoException;
import io.github.anismelow.arelu.shared.exception.RecursoNoEncontradoException;

@ExtendWith(MockitoExtension.class)
class ProductoServiceTest {

    @Mock
    private ProductoRepository productoRepository;

    @InjectMocks
    private ProductoService productoService;

    @Test
    void creaElProductoQuitandoLosEspacios() {
        when(productoRepository.existePorNombre("roles")).thenReturn(false);
        when(productoRepository.save(any(Producto.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        ProductoResponse respuesta = productoService.crear(new ProductoRequest(" roles ", UnidadVenta.UNIDADES));

        assertThat(respuesta.nombre()).isEqualTo("roles");
        assertThat(respuesta.unidadVenta()).isEqualTo(UnidadVenta.UNIDADES);
        assertThat(respuesta.activo()).isTrue();

    }
     @Test
    void noCreaUnProductoRepetido() {
        // PREPARAR: "Tarta" ya existe
        when(productoRepository.existePorNombre("Tarta")).thenReturn(true);

        // EJECUTAR + COMPROBAR: salta la excepción de conflicto
        assertThatThrownBy(() -> productoService.crear(new ProductoRequest("Tarta", UnidadVenta.PERSONAS)))
                .isInstanceOf(ConflictoException.class);

        // COMPROBAR: nunca se llegó a guardar
        verify(productoRepository, never()).save(any());
    }

    @Test
    void desactivaElProducto() {
        // PREPARAR: el repositorio "encuentra" una tarta activa con id 1
        Producto tarta = new Producto("Tarta", UnidadVenta.PERSONAS);
        when(productoRepository.findById(1L)).thenReturn(Optional.of(tarta));

        // EJECUTAR
        productoService.desactivar(1L);

        // COMPROBAR: esa misma tarta ya no está activa
        assertThat(tarta.isActivo()).isFalse();
    }

    @Test
    void lanzaNoEncontradoSiElProductoNoExiste() {
        // PREPARAR: el repositorio no encuentra nada con id 99
        when(productoRepository.findById(99L)).thenReturn(Optional.empty());

        // EJECUTAR + COMPROBAR: salta el 404
        assertThatThrownBy(() -> productoService.desactivar(99L))
                .isInstanceOf(RecursoNoEncontradoException.class);
    }

    @Test
    void renombraElProductoSinGuardarloAMano() {
        // PREPARAR: el 4 se llama "Tarat" y nadie más se llama "Tarta"
        Producto tarat = new Producto("Tarat", UnidadVenta.PERSONAS);
        when(productoRepository.findById(4L)).thenReturn(Optional.of(tarat));
        when(productoRepository.existePorNombreEnOtro("Tarta", 4L)).thenReturn(false);

        // EJECUTAR: con espacios de sobra
        ProductoResponse respuesta = productoService.renombrar(4L, new RenombrarProductoRequest(" Tarta "));

        // COMPROBAR: la respuesta y LA MISMA entidad tienen el nombre limpio, y nadie llamó a save (dirty checking)
        assertThat(respuesta.nombre()).isEqualTo("Tarta");
        assertThat(tarat.getNombre()).isEqualTo("Tarta");
        verify(productoRepository, never()).save(any());
    }

    @Test
    void noRenombraSiOtroProductoYaSeLlamaAsi() {
        // PREPARAR: el 4 es "Tarat", y OTRO producto ya se llama "Tarta"
        Producto tarat = new Producto("Tarat", UnidadVenta.PERSONAS);
        when(productoRepository.findById(4L)).thenReturn(Optional.of(tarat));
        when(productoRepository.existePorNombreEnOtro("Tarta", 4L)).thenReturn(true);

        // EJECUTAR + COMPROBAR: 409
        assertThatThrownBy(() -> productoService.renombrar(4L, new RenombrarProductoRequest("Tarta")))
                .isInstanceOf(ConflictoException.class);

        // COMPROBAR: el nombre NO cambió (el if va antes de renombrar)
        assertThat(tarat.getNombre()).isEqualTo("Tarat");
    }

    @Test
    void activaUnProductoRetirado() {
        // PREPARAR: una tarta RETIRADA (si estuviera activa, el test pasaría aunque activar no hiciera nada)
        Producto tarta = new Producto("Tarta", UnidadVenta.PERSONAS);
        tarta.desactivar();
        when(productoRepository.findById(1L)).thenReturn(Optional.of(tarta));

        // EJECUTAR
        productoService.activar(1L);

        // COMPROBAR
        assertThat(tarta.isActivo()).isTrue();
    }
}
