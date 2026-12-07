package io.github.anismelow.arelu.presupuesto.dto;

import java.math.BigDecimal;
import java.util.List;

public record PresupuestoResponse(
        List<ProductoPresupuestoResponse> productos,
        BigDecimal totalIngredientes,
        BigDecimal totalConceptos,
        BigDecimal materiales,
        BigDecimal horas,
        BigDecimal precioHora,
        BigDecimal manoDeObra,
        BigDecimal costeTotal,
        BigDecimal margenPorcentaje,
        BigDecimal beneficio,
        BigDecimal precioSugerido
) {
}
