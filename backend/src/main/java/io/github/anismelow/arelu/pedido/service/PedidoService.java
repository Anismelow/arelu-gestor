package io.github.anismelow.arelu.pedido.service;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Objects;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.anismelow.arelu.pedido.dto.ActualizarPedidoRequest;
import io.github.anismelow.arelu.pedido.dto.CrearPedidoRequest;
import io.github.anismelow.arelu.pedido.dto.DetalleProductoRequest;
import io.github.anismelow.arelu.pedido.dto.PedidoResponse;
import io.github.anismelow.arelu.pedido.model.DatosPedido;
import io.github.anismelow.arelu.pedido.model.Desglose;
import io.github.anismelow.arelu.pedido.model.EstadoPedido;
import io.github.anismelow.arelu.pedido.model.Pedido;
import io.github.anismelow.arelu.pedido.repository.PedidoRepository;
import io.github.anismelow.arelu.presupuesto.dto.PresupuestoRequest;
import io.github.anismelow.arelu.presupuesto.dto.PresupuestoResponse;
import io.github.anismelow.arelu.presupuesto.dto.ProductoPresupuestoResponse;
import io.github.anismelow.arelu.presupuesto.service.PresupuestoService;
import io.github.anismelow.arelu.producto.service.ProductoService;
import io.github.anismelow.arelu.shared.exception.RecursoNoEncontradoException;
import io.github.anismelow.arelu.shared.exception.ReglaNegocioException;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PedidoService {

    private final PedidoRepository pedidoRepository;
    private final PresupuestoService presupuestoService;
    private final ProductoService productoService;
    private final Clock reloj;

    public List<PedidoResponse> listar(EstadoPedido estado) {
        // Los pendientes, el más urgente primero; los entregados y cancelados, el más reciente primero
        Sort.Direction direccion = estado == EstadoPedido.PENDIENTE ? Sort.Direction.ASC : Sort.Direction.DESC;
        return pedidoRepository.findByEstado(estado, Sort.by(direccion, "fechaEntrega", "id")).stream()
                .map(PedidoResponse::from)
                .toList();
    }

    public PedidoResponse obtener(Long id) {
        return PedidoResponse.from(buscarPorId(id));
    }

    @Transactional
    public PedidoResponse crear(CrearPedidoRequest request) {
        PresupuestoRequest presupuestoRequest = request.presupuesto();

        // COMPROBAR: lo que la calculadora permite pero un pedido no
        if (presupuestoRequest.productos().isEmpty()) {
            throw new ReglaNegocioException("Un pedido necesita al menos un producto");
        }
        if (request.detalles().size() != presupuestoRequest.productos().size()) {
            throw new ReglaNegocioException("Cada producto del pedido necesita sus detalles (aunque vayan vacíos)");
        }

        // EJECUTAR: recalcular AQUÍ con la misma fórmula; nunca nos fiamos de un importe del navegador
        PresupuestoResponse presupuesto = presupuestoService.calcular(presupuestoRequest);
        presupuesto.productos().forEach(PedidoService::comprobarCantidad);

        // El precio acordado manda; si no se ha puesto, el sugerido
        BigDecimal precioFinal = Objects.requireNonNullElse(request.precioFinal(), presupuesto.precioSugerido());
        DatosPedido datos = new DatosPedido(request.clienteNombre().trim(), opcional(request.clienteTelefono()),
                request.fechaEntrega(), opcional(request.lugarEntrega()), opcional(request.notas()),
                precioFinal, request.anticipo());
        Pedido pedido = new Pedido(datos, desgloseDe(presupuesto), Instant.now(reloj));

        for (int i = 0; i < presupuesto.productos().size(); i++) {
            ProductoPresupuestoResponse calculado = presupuesto.productos().get(i);
            DetalleProductoRequest detalle = request.detalles().get(i);
            // El producto ya está en memoria (lo cargó el cálculo): Hibernate no repite la consulta
            pedido.anadirProducto(productoService.buscarPorId(calculado.productoId()), calculado.cantidad(),
                    opcional(detalle.saborBizcocho()), opcional(detalle.relleno()), opcional(detalle.decoracion()),
                    calculado.subtotal());
        }

        // cascade = ALL: se guardan el pedido y sus productos
        return PedidoResponse.from(pedidoRepository.save(pedido));
    }

    @Transactional
    public PedidoResponse actualizar(Long id, ActualizarPedidoRequest request) {
        Pedido pedido = buscarPorId(id);
        pedido.actualizar(new DatosPedido(request.clienteNombre().trim(), opcional(request.clienteTelefono()),
                request.fechaEntrega(), opcional(request.lugarEntrega()), opcional(request.notas()),
                request.precioFinal(), request.anticipo()));
        return PedidoResponse.from(pedido);
    }

    @Transactional
    public void entregar(Long id) {
        buscarPorId(id).entregar();
    }

    @Transactional
    public void cancelar(Long id) {
        buscarPorId(id).cancelar();
    }

    private Pedido buscarPorId(Long id) {
        return pedidoRepository.findConProductosById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el pedido con id " + id));
    }

    /** Para calcular basta con los ingredientes; para un pedido hay que saber para cuántos es. */
    private static void comprobarCantidad(ProductoPresupuestoResponse producto) {
        if (producto.cantidad() == null) {
            throw new ReglaNegocioException("Indica para cuántas personas o unidades es " + producto.nombre());
        }
    }

    private static Desglose desgloseDe(PresupuestoResponse presupuesto) {
        return new Desglose(presupuesto.totalIngredientes(), presupuesto.totalConceptos(), presupuesto.horas(),
                presupuesto.precioHora(), presupuesto.manoDeObra(), presupuesto.costeTotal(),
                presupuesto.margenPorcentaje(), presupuesto.precioSugerido());
    }

    /** "" o "   " se guardan como null: en la BD "no hay teléfono" se escribe de una sola forma. */
    private static String opcional(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }
}
