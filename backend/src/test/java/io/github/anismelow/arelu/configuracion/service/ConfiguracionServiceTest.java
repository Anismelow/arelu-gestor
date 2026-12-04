package io.github.anismelow.arelu.configuracion.service;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import io.github.anismelow.arelu.configuracion.model.Configuracion;
import io.github.anismelow.arelu.configuracion.repository.ConfiguracionRepository;

@ExtendWith(MockitoExtension.class)
class ConfiguracionServiceTest {

    @Mock
    private ConfiguracionRepository configuracionRepository;

    @InjectMocks
    private ConfiguracionService configuracionService;

    @Test
    void lanzaErrorDelServidorSiFaltaLaFilaDeConfiguracion() {
        // PREPARAR: alguien borró la fila a mano
        when(configuracionRepository.findById(Configuracion.ID)).thenReturn(Optional.empty());

        // EJECUTAR + COMPROBAR: es un fallo NUESTRO → IllegalStateException (500), no un 404
        assertThatThrownBy(() -> configuracionService.obtener())
                .isInstanceOf(IllegalStateException.class);
    }
}