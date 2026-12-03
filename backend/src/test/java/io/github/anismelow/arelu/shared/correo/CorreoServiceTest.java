package io.github.anismelow.arelu.shared.correo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;

@ExtendWith(MockitoExtension.class)
public class CorreoServiceTest {

    @Mock
    private JavaMailSender mailSender;

    @Test
    void enviaElCodigoAlDestinatarioDesdeLaCuentaDeLaApp() {
        CorreoService correoService = new CorreoService(mailSender, "app@arelu.test");

        // EJECUTAR: enviar el código "CODIGO-123" a "mama@arelu.test"
        correoService.enviarCodigoDeRecuperacion("mama@arelu.test", "CODIGO-123");

        // CAPTURAR: la carta que recibió el cartero
        ArgumentCaptor<SimpleMailMessage> captor = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender).send(captor.capture());
        SimpleMailMessage carta = captor.getValue();

        // COMPROBAR: getFrom() es "app@arelu.test"
        assertThat(carta.getFrom()).isEqualTo("app@arelu.test");

        // COMPROBAR: getTo() contiene exactamente "mama@arelu.test"
        assertThat(carta.getTo()).containsExactly("mama@arelu.test"); 
       // COMPROBAR: // getText() contiene "CODIGO-123"
        assertThat(carta.getText()).contains("CODIGO-123");
    }

}
