package io.github.anismelow.arelu.shared.correo;


import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;


@Service
public class CorreoService {

    private final JavaMailSender mailSender;
    private final String remitente;

    public CorreoService(JavaMailSender mailSender,
            @Value("${spring.mail.username}") String remitente) {

        this.mailSender = mailSender;
        this.remitente = remitente;

    }

    @Async 
    public void enviarCodigoDeRecuperacion(String destinatario, String codigo) {
        // 1. crear una carta vacía (SimpleMailMessage)
        SimpleMailMessage mensaje = new SimpleMailMessage();
        // 2. ponerle el remitente
        mensaje.setFrom(remitente);
        // 3. ponerle el destinatario
        mensaje.setTo(destinatario);
        // 4. ponerle el asunto: "Arelú · Recupera tu contraseña"
        mensaje.setSubject("Arelú - Recupera tu contraseña");
        // 5. ponerle el texto (el bloque de arriba, con el código)
        mensaje.setText("""
                Hola,

                Has pedido restablecer tu contraseña de Arelú. Tu código es:

                %s

                Caduca en 30 minutos y solo sirve una vez.
                Si no lo has pedido tú, ignora este correo: tu contraseña no cambiará.
                """.formatted(codigo));
        // 6. dársela al cartero
        mailSender.send(mensaje);

    }
}
