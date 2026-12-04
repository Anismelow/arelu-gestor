package io.github.anismelow.arelu.pedido.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import io.github.anismelow.arelu.pedido.dto.ActualizarPedidoRequest;
import io.github.anismelow.arelu.pedido.dto.CrearPedidoRequest;
import io.github.anismelow.arelu.pedido.dto.PedidoResponse;
import io.github.anismelow.arelu.pedido.model.EstadoPedido;
import io.github.anismelow.arelu.pedido.service.PedidoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/pedidos")
@RequiredArgsConstructor
public class PedidoController {

    private final PedidoService pedidoService;

    /** GET /api/pedidos → los pendientes; GET /api/pedidos?estado=ENTREGADO → los entregados. */
    @GetMapping
    public List<PedidoResponse> listar(
            @RequestParam(name = "estado", defaultValue = "PENDIENTE") EstadoPedido estado) {
        return pedidoService.listar(estado);
    }

    @GetMapping("/{id}")
    public PedidoResponse obtener(@PathVariable("id") Long id) {
        return pedidoService.obtener(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PedidoResponse crear(@Valid @RequestBody CrearPedidoRequest request) {
        return pedidoService.crear(request);
    }

    @PutMapping("/{id}")
    public PedidoResponse actualizar(@PathVariable("id") Long id, @Valid @RequestBody ActualizarPedidoRequest request) {
        return pedidoService.actualizar(id, request);
    }

    @PatchMapping("/{id}/entregar")
    public ResponseEntity<Void> entregar(@PathVariable("id") Long id) {
        pedidoService.entregar(id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/cancelar")
    public ResponseEntity<Void> cancelar(@PathVariable("id") Long id) {
        pedidoService.cancelar(id);
        return ResponseEntity.noContent().build();
    }
}
