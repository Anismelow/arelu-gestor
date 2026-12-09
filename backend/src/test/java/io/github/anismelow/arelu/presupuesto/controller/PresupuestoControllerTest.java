package io.github.anismelow.arelu.presupuesto.controller;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import io.github.anismelow.arelu.presupuesto.service.PresupuestoService;

@WebMvcTest(PresupuestoController.class)
@AutoConfigureMockMvc(addFilters = false)
class PresupuestoControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private PresupuestoService presupuestoService;

    @Test
    void validaLasLineasQueVanDentroDeLosProductos() throws Exception {
        // Una cantidad 0 escondida en productos[0].ingredientes[0]: el @Valid de las listas la tiene que ver
        mockMvc.perform(post("/api/presupuestos/calcular")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"productos": [{"productoId": 1, "ingredientes": [
                                    {"ingredienteId": 1, "cantidad": 0, "unidad": "GRAMO"}]}],
                                 "conceptos": [], "horas": 1}
                                """))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(presupuestoService);
    }
}
