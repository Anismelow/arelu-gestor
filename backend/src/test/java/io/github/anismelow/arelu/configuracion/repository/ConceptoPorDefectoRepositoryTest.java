package io.github.anismelow.arelu.configuracion.repository;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import io.github.anismelow.arelu.configuracion.model.ConceptoPorDefecto;

@SpringBootTest
@Transactional
class ConceptoPorDefectoRepositoryTest {

    @Autowired
    private ConceptoPorDefectoRepository conceptoPorDefectoRepository;

    @Test
    void unConceptoNoChocaConsigoMismo() {
        // PREPARAR
        ConceptoPorDefecto luz = conceptoPorDefectoRepository.saveAndFlush(
                new ConceptoPorDefecto("Luz Prueba Zeta", new BigDecimal("1.50")));

        // EJECUTAR + COMPROBAR: con SU PROPIO id, no cuenta como duplicado
        assertThat(conceptoPorDefectoRepository.existePorNombreEnOtro("luz prueba zeta", luz.getId())).isFalse();
    }

    @Test
    void detectaQueOtroConceptoYaTieneEseNombre() {
        // PREPARAR: dos conceptos distintos
        conceptoPorDefectoRepository.saveAndFlush(new ConceptoPorDefecto("Luz Prueba Zeta", new BigDecimal("1.50")));
        ConceptoPorDefecto agua = conceptoPorDefectoRepository.saveAndFlush(
                new ConceptoPorDefecto("Agua Prueba Zeta", new BigDecimal("0.30")));

        // EJECUTAR + COMPROBAR: si el AGUA quisiera llamarse como la luz → sí hay OTRO
        assertThat(conceptoPorDefectoRepository.existePorNombreEnOtro("LUZ PRUEBA ZETA", agua.getId())).isTrue();
    }
}