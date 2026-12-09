package io.github.anismelow.arelu.receta.controller;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import io.github.anismelow.arelu.receta.service.RecetaService;

@WebMvcTest(RecetaController.class)
@AutoConfigureMockMvc(addFilters = false)
class RecetaControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private RecetaService recetaService;

    @Test
    void unaRecetaSinIngredientesDevuelve400() throws Exception {
        mockMvc.perform(post("/api/recetas")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nombre": "Alfajores", "productoId": 1, "rendimiento": 24, "ingredientes": []}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.ingredientes").value("Añade al menos un ingrediente"));

        verifyNoInteractions(recetaService);
    }

    @Test
    void unaRecetaParaCeroPersonasDevuelve400() throws Exception {
        mockMvc.perform(post("/api/recetas")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nombre": "Alfajores", "productoId": 1, "rendimiento": 0, "ingredientes": [
                                    {"ingredienteId": 1, "cantidad": 300, "unidad": "GRAMO"}]}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.rendimiento").exists());

        verifyNoInteractions(recetaService);
    }
}
