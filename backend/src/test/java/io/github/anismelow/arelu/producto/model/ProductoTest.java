package io.github.anismelow.arelu.producto.model;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;


public class ProductoTest {

    private final Producto producto = new Producto("Producto test", UnidadVenta.UNIDADES);

    @Test 
    void unProductoNuevoEstaActivo(){
        assertThat(producto.isActivo()).isTrue();
    }

    @Test
    void alDesactivarDejaDeEstarActivo(){
        producto.desactivar();

        assertThat(producto.isActivo()).isFalse();
    }

    @Test
    void desactivarDosVecesNoFalla(){
        producto.desactivar();
        producto.desactivar();

        assertThat(producto.isActivo()).isFalse();
    }


}
