package io.github.anismelow.arelu.producto.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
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

import io.github.anismelow.arelu.producto.dto.ProductoResponse;
import io.github.anismelow.arelu.producto.model.UnidadVenta;
import io.github.anismelow.arelu.producto.service.ProductoService;

@WebMvcTest(ProductoController.class)
@AutoConfigureMockMvc(addFilters = false)
class ProductoControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ProductoService productoService;

    @Test
    void creaUnProductoYDevuelve201() throws Exception {
        // PREPARAR: el servicio "crea" las galletas
        when(productoService.crear(any()))
                .thenReturn(new ProductoResponse(1L, "Galletas New York", UnidadVenta.UNIDADES, true));

        // EJECUTAR + COMPROBAR
        mockMvc.perform(post("/api/productos")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nombre": "Galletas New York", "unidadVenta": "UNIDADES"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nombre").value("Galletas New York"))
                .andExpect(jsonPath("$.activo").value(true));
    }

    @Test
    void devuelve400SiElNombreEstaEnBlanco() throws Exception {
        // EJECUTAR + COMPROBAR: nombre con solo espacios
        mockMvc.perform(post("/api/productos")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nombre": "   ", "unidadVenta": "UNIDADES"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.nombre").value("El nombre es obligatorio"));

        // COMPROBAR: la petición se paró ANTES de llegar al servicio
        verifyNoInteractions(productoService);
    }

    @Test
    void devuelve400SiLaUnidadDeVentaNoExiste() throws Exception {
        mockMvc.perform(post("/api/productos")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nombre": "Bizcocho", "unidadVenta": "KILOS"}
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void desactivaYDevuelve204() throws Exception {
        // EJECUTAR + COMPROBAR
        mockMvc.perform(patch("/api/productos/1/desactivar"))
                .andExpect(status().isNoContent());

        // COMPROBAR: el servicio recibió el id de la URL
        verify(productoService).desactivar(1L);
    }

    @Test
    void renombraYDevuelve200() throws Exception {
        // PREPARAR: el servicio "renombra" el 4
        when(productoService.renombrar(eq(4L), any()))
                .thenReturn(new ProductoResponse(4L, "Tarta", UnidadVenta.PERSONAS, true));

        // EJECUTAR + COMPROBAR: 200 (no 201: no se crea nada) con el nombre nuevo
        mockMvc.perform(patch("/api/productos/4")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nombre": "Tarta"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Tarta"));
    }

    @Test
    void devuelve400SiElNuevoNombreEstaEnBlanco() throws Exception {
        // EJECUTAR + COMPROBAR: es el test del @Valid
        mockMvc.perform(patch("/api/productos/4")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nombre": "   "}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errores.nombre").value("El nombre es obligatorio"));

        // COMPROBAR: se paró en la puerta, antes de llegar al servicio
        verifyNoInteractions(productoService);
    }

    @Test
    void activaYDevuelve204() throws Exception {
        mockMvc.perform(patch("/api/productos/1/activar"))
                .andExpect(status().isNoContent());

        // COMPROBAR: el servicio recibió el id de la URL
        verify(productoService).activar(1L);
    }
}
