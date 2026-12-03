package io.github.anismelow.arelu.auth.service;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class GeneradorDeCodigosTest {

    private final GeneradorDeCodigos generador = new GeneradorDeCodigos();

    @Test
    void elCodigoTiene43CaracteresYCambiaCadaVez() {
        String primero = generador.nuevoCodigo();
        String segundo = generador.nuevoCodigo();
        assertThat(primero).hasSize(43).isNotEqualTo(segundo);

    }

    @Test
    void laHuellaEsSiempreLaMismaParaElMismoCodigo() {
        // huella("hola") dos veces → iguales
        String huellaUno = generador.huella("hola");
        String huellaDos = generador.huella("hola");
        assertThat(huellaUno).isEqualTo(huellaDos);
    }

    @Test
    void laHuellaDeAbcEsLaOficial() {
        // huella("abc") →
        // "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
        String huella = generador.huella("abc");
        assertThat(huella).isEqualTo("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");

    }
}