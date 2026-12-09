package io.github.anismelow.arelu.pedido.controller;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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

import io.github.anismelow.arelu.pedido.service.PedidoService;

@WebMvcTest(PedidoController.class)
@AutoConfigureMockMvc(addFilters = false)
class PedidoControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private PedidoService pedidoService;

    @Test
    void unPedidoSinClienteNiFechaDevuelve400() throws Exception {
        mockMvc.perform(post("/api/pedidos")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"clienteNombre": " ", "detalles": [],
                                 "presupuesto": {"productos": [], "conceptos": [], "horas": 0}}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.clienteNombre").exists())
                .andExpect(jsonPath("$.errores.fechaEntrega").exists());

        verifyNoInteractions(pedidoService);
    }

    @Test
    void unEstadoQueNoExisteDevuelve400() throws Exception {
        mockMvc.perform(get("/api/pedidos").param("estado", "PERDIDO"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(pedidoService);
    }
}
