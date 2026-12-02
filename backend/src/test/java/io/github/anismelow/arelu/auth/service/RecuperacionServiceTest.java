package io.github.anismelow.arelu.auth.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import io.github.anismelow.arelu.shared.exception.ReglaNegocioException;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import io.github.anismelow.arelu.auth.model.TokenRecuperacion;
import io.github.anismelow.arelu.auth.repository.TokenRecuperacionRepository;
import io.github.anismelow.arelu.shared.correo.CorreoService;
import io.github.anismelow.arelu.usuario.model.Rol;
import io.github.anismelow.arelu.usuario.model.Usuario;
import io.github.anismelow.arelu.usuario.repository.UsuarioRepository;

@ExtendWith(MockitoExtension.class)
public class RecuperacionServiceTest {

    private static final Instant AHORA = Instant.parse("2026-12-01T10:00:00Z");

    @Mock
    private UsuarioRepository usuarioRepository;
    @Mock
    private TokenRecuperacionRepository tokenRepository;
    @Mock
    private GeneradorDeCodigos generador;
    @Mock
    private CorreoService correoService;

    private RecuperacionService servicio;

    @Mock
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void preparar() {
        Clock relojParado = Clock.fixed(AHORA, ZoneOffset.UTC);
        servicio = new RecuperacionService(usuarioRepository, tokenRepository, generador, correoService,
                passwordEncoder, relojParado);
    }

    @Test
    void siElEmailNoExisteNoHaceNada() {
        when(usuarioRepository.buscarPorEmail("nadie@arelu.test")).thenReturn(Optional.empty());

        servicio.solicitar("nadie@arelu.test");

        verifyNoInteractions(tokenRepository, generador, correoService);
    }

    @Test
    void siElUsuarioEstaDesactivadoNoHaceNada() {
        Usuario usuario = new Usuario("arelis", "arelis@test.com", "contrasena-hash", Rol.SUB_ADMIN);
        usuario.desactivar();
        when(usuarioRepository.buscarPorEmail("arelis@test.com")).thenReturn(Optional.of(usuario));
        servicio.solicitar("arelis@test.com");
        verifyNoInteractions(tokenRepository, generador, correoService);
    }

    @Test
    void guardaLaHuellaYEnviaElCodigo() {
        // PREPARAR: un usuario "mama" ACTIVO + el guion de buscarPorEmail
        Usuario mama = new Usuario("mama", "mama@arelu.test", "hash-falso", Rol.SUB_ADMIN);

        when(usuarioRepository.buscarPorEmail("mama@arelu.test")).thenReturn(Optional.of(mama));
        // PREPARAR: guion del generador: nuevoCodigo() → "CODIGO" y huella("CODIGO") →
        // // // "HUELLA"

        when(generador.nuevoCodigo()).thenReturn("CODIGO");
        when(generador.huella("CODIGO")).thenReturn("HUELLA");

        // EJECUTAR: solicitar con su email
        servicio.solicitar("mama@arelu.test");

        // COMPROBAR: se anularon sus pendientes (verify de anularPendientes, con //
        // mama y // // AHORA)
        verify(tokenRepository).anularPendientes(mama, AHORA);

        // CAPTURAR: el TokenRecuperacion que se guardó
        ArgumentCaptor<TokenRecuperacion> captor = ArgumentCaptor.forClass(TokenRecuperacion.class);
        verify(tokenRepository).save(captor.capture());
        TokenRecuperacion guardado = captor.getValue();

        // COMPROBAR: su tokenHash es "HUELLA"
        assertThat(guardado.getTokenHash()).isEqualTo("HUELLA");

        // COMPROBAR: su expiraEn es exactamente las 10:30
        assertThat(guardado.getExpiraEn()).isEqualTo(Instant.parse("2026-12-01T10:30:00Z"));
        // COMPROBAR: se envió "CODIGO" al email de mama (verify del correoService)
        verify(correoService).enviarCodigoDeRecuperacion("mama@arelu.test", "CODIGO");
    }

    @Test
    void conUnCodigoValidoCambiaLaContrasenaYLoGasta() {
        // ① mamá activa con "hash-viejo"
        Usuario mama = new Usuario("mama", "mama@test.arelu", "hash-viejo", Rol.SUB_ADMIN);
        // ② token vigente (caduca a las 10:30)
        TokenRecuperacion token = new TokenRecuperacion(mama, "HUELLA", Instant.parse("2026-12-01T10:30:00Z"));
        // ③ los tres guiones
        when(generador.huella("CODIGO")).thenReturn("HUELLA");
        when(tokenRepository.findByTokenHash("HUELLA")).thenReturn(Optional.of(token));
        when(passwordEncoder.encode("NuevaClave123")).thenReturn("hash-nuevo");

        // ④ ejecutar
        servicio.restablecer("CODIGO", "NuevaClave123");

        // ⑤ comprobar
        assertThat(mama.getContrasenaHash()).isEqualTo("hash-nuevo");
        assertThat(token.getUsadoEn()).isEqualTo(AHORA);
    }

    @Test
    void conUnCodigoCaducadoLanzaErrorYNoCambiaNada() {
        Usuario mama = new Usuario("mama", "mama@arelu.test", "hash-viejo", Rol.SUB_ADMIN);
        TokenRecuperacion token = new TokenRecuperacion(mama, "HUELLA", Instant.parse("2026-12-01T09:59:00Z"));
        when(generador.huella("CODIGO")).thenReturn("HUELLA");
        when(tokenRepository.findByTokenHash("HUELLA")).thenReturn(Optional.of(token));

        assertThatThrownBy(() -> servicio.restablecer("CODIGO", "NuevaClave123"))
                .isInstanceOf(ReglaNegocioException.class);

        assertThat(mama.getContrasenaHash()).isEqualTo("hash-viejo");
        verifyNoInteractions(passwordEncoder);
    }

    @Test
    void conUnCodigoQueNoExisteLanzaError() {
        when(generador.huella("FALSO")).thenReturn("HUELLA-FALSA");
        when(tokenRepository.findByTokenHash("HUELLA-FALSA")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> servicio.restablecer("FALSO", "NuevaClave123"))
                .isInstanceOf(ReglaNegocioException.class);

        verifyNoInteractions(passwordEncoder);
    }

}
