package io.github.anismelow.arelu.venta.controller;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import io.github.anismelow.arelu.venta.service.VentaService;

@WebMvcTest(VentaController.class)
@AutoConfigureMockMvc(addFilters = false)
class VentaControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private VentaService ventaService;

    @Test
    void sinFechasDevuelve400() throws Exception {
        mockMvc.perform(get("/api/ventas/resumen"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(ventaService);
    }

    @Test
    void unaFechaMalEscritaDevuelve400() throws Exception {
        mockMvc.perform(get("/api/ventas/resumen").param("desde", "01/12/2026").param("hasta", "2026-12-31"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(ventaService);
    }
}
