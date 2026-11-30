package io.github.anismelow.arelu.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import com.jayway.jsonpath.JsonPath;

import io.github.anismelow.arelu.usuario.config.AdminProperties;

@SpringBootTest
@AutoConfigureMockMvc
public class AutenticacionIntegracionTest {
    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AdminProperties adminProperties;

    @Test
    void elAdminHaceLoginYUsaSuToken() throws Exception {
        // 1. LOGIN de verdad, con el admin del .env
        MvcResult resultado = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"nombreDeUsuario": "%s", "contrasena": "%s"}
                        """.formatted(adminProperties.nombreDeUsuario(), adminProperties.contrasena())))
                .andExpect(status().isOk())
                .andReturn();

        // 2. Sacar el token del JSON
        String token = JsonPath.read(resultado.getResponse().getContentAsString(), "$.token");

        // 3. Usar la pulsera REAL en una ruta solo para ADMIN
        mockMvc.perform(get("/api/usuarios")
                .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
    }

    @Test
    void unaContrasenaIncorrectaDevuelve401ConMensaje() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"nombreDeUsuario": "%s", "contrasena": "%s"}
                        """.formatted(adminProperties.nombreDeUsuario(), adminProperties.contrasena() + "X")))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Usuario o contraseña incorrectos"));
    }
}
