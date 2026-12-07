package io.github.anismelow.arelu.presupuesto.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Stream;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.anismelow.arelu.configuracion.dto.ConfiguracionResponse;
import io.github.anismelow.arelu.configuracion.service.ConfiguracionService;
import io.github.anismelow.arelu.materiaprima.dto.PrecioReferencia;
import io.github.anismelow.arelu.materiaprima.service.PrecioReferenciaService;
import io.github.anismelow.arelu.presupuesto.dto.LineaConceptoRequest;
import io.github.anismelow.arelu.presupuesto.dto.LineaIngredienteRequest;
import io.github.anismelow.arelu.presupuesto.dto.LineaIngredienteResponse;
import io.github.anismelow.arelu.presupuesto.dto.PresupuestoRequest;
import io.github.anismelow.arelu.presupuesto.dto.PresupuestoResponse;
import io.github.anismelow.arelu.presupuesto.dto.ProductoPresupuestoRequest;
import io.github.anismelow.arelu.presupuesto.dto.ProductoPresupuestoResponse;
import io.github.anismelow.arelu.producto.dto.ProductoResponse;
import io.github.anismelow.arelu.producto.service.ProductoService;
import io.github.anismelow.arelu.shared.exception.ReglaNegocioException;
import lombok.RequiredArgsConstructor;

/**
 * La calculadora: el botón "Calcular" (y, más adelante, el pedido) usan ESTE cálculo.
 * Una sola fórmula en un solo sitio: lo que se ve es lo que se guarda.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true) // todas las consultas comparten una conexión
public class PresupuestoService {

    private static final BigDecimal CIEN = new BigDecimal("100");
    private static final int DECIMALES_DINERO = 2;

    private final PrecioReferenciaService precioReferenciaService;
    private final ProductoService productoService;
    private final ConfiguracionService configuracionService;

    /** PRECIO SUGERIDO = (ingredientes + gastos + horas × precio/hora) × (1 + margen / 100). No guarda nada. */
    public PresupuestoResponse calcular(PresupuestoRequest request) {
        // PREPARAR: precio/hora y margen del request o, si faltan, los de la configuración
        ConfiguracionResponse configuracion = configuracionService.obtener();
        BigDecimal precioHora = Objects.requireNonNullElse(request.precioHora(), configuracion.precioHora());
        BigDecimal margen = Objects.requireNonNullElse(request.margenPorcentaje(), configuracion.margenPorcentaje());

        // Si la harina sale en la tarta y en los cupcakes, su precio se busca UNA sola vez
        Map<Long, PrecioReferencia> precios = new HashMap<>();

        // EJECUTAR: costear cada producto y sumarlo todo
        List<ProductoPresupuestoResponse> productos = request.productos().stream()
                .map(producto -> costearProducto(producto, precios))
                .toList();

        BigDecimal totalIngredientes = sumar(productos.stream().map(ProductoPresupuestoResponse::subtotal));
        BigDecimal totalConceptos = sumar(request.conceptos().stream().map(LineaConceptoRequest::importe));
        BigDecimal materiales = totalIngredientes.add(totalConceptos);
        BigDecimal manoDeObra = redondear(request.horas().multiply(precioHora));
        BigDecimal costeTotal = materiales.add(manoDeObra);
        // Un solo redondeo, al final
        BigDecimal precioSugerido = costeTotal.multiply(CIEN.add(margen))
                .divide(CIEN, DECIMALES_DINERO, RoundingMode.HALF_UP);

        // DEVOLVER: el desglose completo
        return new PresupuestoResponse(productos, totalIngredientes, totalConceptos, materiales,
                request.horas(), precioHora, manoDeObra, costeTotal, margen,
                precioSugerido.subtract(costeTotal), precioSugerido);
    }

    private ProductoPresupuestoResponse costearProducto(ProductoPresupuestoRequest linea, Map<Long, PrecioReferencia> precios) {
        // COMPROBAR: el producto existe (404) y está a la venta
        ProductoResponse producto = productoService.obtener(linea.productoId());
        if (!producto.activo()) {
            throw new ReglaNegocioException(producto.nombre() + " está retirado: no se puede presupuestar");
        }

        List<LineaIngredienteResponse> ingredientes = linea.ingredientes().stream()
                .map(ingrediente -> costearIngrediente(ingrediente, precios))
                .toList();
        BigDecimal subtotal = sumar(ingredientes.stream().map(LineaIngredienteResponse::importe));

        // "0,36 € por persona": solo si se sabe para cuántos es
        BigDecimal costePorUnidad = linea.cantidad() == null ? null
                : subtotal.divide(BigDecimal.valueOf(linea.cantidad()), DECIMALES_DINERO, RoundingMode.HALF_UP);

        return new ProductoPresupuestoResponse(producto.id(), producto.nombre(), producto.unidadVenta(),
                linea.cantidad(), ingredientes, subtotal, costePorUnidad);
    }

    private LineaIngredienteResponse costearIngrediente(LineaIngredienteRequest linea, Map<Long, PrecioReferencia> precios) {
        // PREPARAR: cuánto vale 1 g / 1 ml / 1 ud (de la caché o preguntando a materia prima)
        PrecioReferencia precio = precios.computeIfAbsent(linea.ingredienteId(), precioReferenciaService::de);

        // COMPROBAR: no se puede gastar "1 litro de harina"
        if (!linea.unidad().esCompatibleCon(precio.tipoMedida())) {
            throw new ReglaNegocioException("La unidad " + linea.unidad() + " no sirve para "
                    + precio.nombre() + ", que se mide por " + precio.tipoMedida());
        }

        // EJECUTAR: pasar a la unidad base (0,5 kg → 500 g) y multiplicar; cada línea se redondea
        BigDecimal importe = redondear(linea.unidad().aUnidadBase(linea.cantidad())
                .multiply(precio.precioPorUnidadBase()));

        return new LineaIngredienteResponse(precio.ingredienteId(), precio.nombre(), linea.cantidad(),
                linea.unidad(), precio.precioPorUnidadBase(), importe);
    }

    /** Suma líneas ya redondeadas: así lo que se ve siempre cuadra. Una lista vacía da 0,00. */
    private BigDecimal sumar(Stream<BigDecimal> importes) {
        return redondear(importes.reduce(BigDecimal.ZERO, BigDecimal::add));
    }

    private BigDecimal redondear(BigDecimal importe) {
        return importe.setScale(DECIMALES_DINERO, RoundingMode.HALF_UP);
    }
}
