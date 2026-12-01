package io.github.anismelow.arelu.auth.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.anismelow.arelu.auth.model.TokenRecuperacion;
import io.github.anismelow.arelu.auth.repository.TokenRecuperacionRepository;
import io.github.anismelow.arelu.shared.correo.CorreoService;
import io.github.anismelow.arelu.shared.exception.ReglaNegocioException;
import io.github.anismelow.arelu.usuario.model.Usuario;
import io.github.anismelow.arelu.usuario.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class RecuperacionService {

    private static final Duration VALIDEZ = Duration.ofMinutes(30);

    private final UsuarioRepository usuarioRepository;
    private final TokenRecuperacionRepository tokenRepository;
    private final GeneradorDeCodigos generador;
    private final CorreoService correoService;
    private final PasswordEncoder passwordEncoder;
    private final Clock reloj;

    public void solicitar(String email) {
        usuarioRepository.buscarPorEmail(email.trim())
                .filter(Usuario::isActivo)
                .ifPresent(this::enviarCodigo);
    }

    private void enviarCodigo(Usuario usuario) {
        Instant ahora = Instant.now(reloj);
        tokenRepository.anularPendientes(usuario, ahora);
        String codigo = generador.nuevoCodigo();
        tokenRepository.save(new TokenRecuperacion(usuario, generador.huella(codigo), ahora.plus(VALIDEZ)));

        correoService.enviarCodigoDeRecuperacion(usuario.getEmail(), codigo);
    }

    public void restablecer(String codigo, String nuevaContrasena) {
        Instant ahora = Instant.now(reloj);

        TokenRecuperacion token = tokenRepository.findByTokenHash(generador.huella(codigo))
                .filter(t -> t.estaVigente(ahora) && t.getUsuario().isActivo())
                .orElseThrow(() -> new ReglaNegocioException("El código no es válido o ha caducado"));

        token.getUsuario().cambiarContrasena(passwordEncoder.encode(nuevaContrasena));

        token.marcarComoUsado(ahora);

    }
}
