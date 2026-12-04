package io.github.anismelow.arelu.configuracion;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import io.github.anismelow.arelu.configuracion.dto.ConfiguracionRequest;
import io.github.anismelow.arelu.configuracion.dto.ConfiguracionResponse;
import io.github.anismelow.arelu.configuracion.service.ConfiguracionService;
import jakarta.persistence.EntityManager;

@SpringBootTest
@Transactional
class ConfiguracionIntegracionTest {

    @Autowired
    private ConfiguracionService configuracionService;

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void actualizarGuardaEnLaBaseDeDatosSinSave() {
        // EJECUTAR: actualizar (el servicio NO llama a save)
        configuracionService.actualizar(new ConfiguracionRequest(new BigDecimal("12.50"), new BigDecimal("35.00")));

        // Forzar el UPDATE y olvidar lo que Hibernate tiene en memoria
        entityManager.flush();
        entityManager.clear();

        // COMPROBAR: al volver a leer DE POSTGRESQL, están los valores nuevos
        ConfiguracionResponse leida = configuracionService.obtener();
        assertThat(leida.precioHora()).isEqualByComparingTo("12.50");
        assertThat(leida.margenPorcentaje()).isEqualByComparingTo("35.00");
    }

    @Test
    void laBaseDeDatosNoPermiteUnaSegundaFila() {
        // EJECUTAR + COMPROBAR: el CHECK (id = 1) lo impide, aunque sea con SQL a mano
        assertThatThrownBy(() -> jdbcTemplate.update(
                "INSERT INTO configuracion (id, precio_hora, margen_porcentaje) VALUES (2, 10.00, 30.00)"))
                .isInstanceOf(DataIntegrityViolationException.class);
    }
}