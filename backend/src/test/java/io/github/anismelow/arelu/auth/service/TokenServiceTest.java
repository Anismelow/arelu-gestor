package io.github.anismelow.arelu.auth.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;


import io.github.anismelow.arelu.shared.security.JwtConfig;
import io.github.anismelow.arelu.shared.security.JwtProperties;

class TokenServiceTest {

    private static final String SECRETO_DE_PRUEBA = "YWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWE=";

    private TokenService tokenService;
    private JwtDecoder jwtDecoder;
    private Authentication arelis;

    @BeforeEach
    void preparar() {
        JwtProperties propiedades = new JwtProperties(SECRETO_DE_PRUEBA, Duration.ofHours(8));
        JwtConfig jwtConfig = new JwtConfig(propiedades); // ← TU JwtConfig de verdad

        tokenService = new TokenService(jwtConfig.jwtEncoder(), propiedades); // 🏭 la máquina
        jwtDecoder = jwtConfig.jwtDecoder(); // 🔍 la lupa

        arelis = UsernamePasswordAuthenticationToken.authenticated(
                "arelis", null, List.of(new SimpleGrantedAuthority("ROLE_SUB_ADMIN")));
    }

    @Test
    void elTokenLlevaElNombreYLosRoles() {
        String token = tokenService.generarToken(arelis);
        Jwt jwt = jwtDecoder.decode(token);

        assertThat(jwt.getSubject()).isEqualTo("arelis");
        assertThat(jwt.getClaimAsStringList("roles")).containsExactly("ROLE_SUB_ADMIN");
    }

    @Test
    void elTokenCaducaEnOchoHoras() {
        // EJECUTAR: fabricar el token de arelis y leerlo con la lupa
        String token = tokenService.generarToken(arelis);
        Jwt jwt = jwtDecoder.decode(token);
        // COMPROBAR: entre iat y exp hay exactamente 8 horas
        Duration duracion = Duration.between(jwt.getIssuedAt(), jwt.getExpiresAt());

        assertThat(duracion).isEqualTo(Duration.ofHours(8));
        
    }

    @Test
    void unTokenManipuladoEsRechazado() {
        String token = tokenService.generarToken(arelis);

        // 😈 Arelis intenta subirse el rol: abre el contenido, lo cambia y lo vuelve a
        // cerrar
        String[] partes = token.split("\\.");
        String contenido = new String(Base64.getUrlDecoder().decode(partes[1]), StandardCharsets.UTF_8);
        String contenidoFalso = contenido.replace("ROLE_SUB_ADMIN", "ROLE_ADMIN");
        String partesFalsas = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(contenidoFalso.getBytes(StandardCharsets.UTF_8));
        String tokenFalso = partes[0] + "." + partesFalsas + "." + partes[2]; // con la firma ORIGINAL

        // 🔍 La lupa recalcula la firma, no coincide → rechazado
        assertThatThrownBy(() -> jwtDecoder.decode(tokenFalso))
                .isInstanceOf(JwtException.class);
    }
}