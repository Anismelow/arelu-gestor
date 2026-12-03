package io.github.anismelow.arelu.producto.repository;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import io.github.anismelow.arelu.producto.model.Producto;
import io.github.anismelow.arelu.producto.model.UnidadVenta;


@SpringBootTest
@Transactional
class ProductoRepositoryTest {

    @Autowired
    private ProductoRepository productoRepository;

    @Test
    void encuentraElNombreSinImportarLasMayusculas() {
        // PREPARAR: guardar un producto con mayúsculas
        productoRepository.saveAndFlush(new Producto("Tarta Prueba Zeta", UnidadVenta.PERSONAS));

        // EJECUTAR + COMPROBAR: buscándolo todo en minúsculas, existe
        assertThat(productoRepository.existePorNombre("tarta prueba zeta")).isTrue();
    }

    @Test
    void noEncuentraUnNombreQueNoExiste() {
        assertThat(productoRepository.existePorNombre("Producto Que No Existe Zeta")).isFalse();
    }

    @Test
    void laBaseDeDatosAceptaCadaUnidadDeVentaDelEnum() {
        // EJECUTAR + COMPROBAR: un producto por cada valor del enum
        for (UnidadVenta unidad : UnidadVenta.values()) {
            productoRepository.saveAndFlush(new Producto("Prueba Zeta " + unidad, unidad));

            assertThat(productoRepository.existePorNombre("Prueba Zeta " + unidad)).isTrue();
        }
    }
}