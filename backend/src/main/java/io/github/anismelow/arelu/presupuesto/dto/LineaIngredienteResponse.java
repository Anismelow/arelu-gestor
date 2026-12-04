package io.github.anismelow.arelu.presupuesto.dto;

import java.math.BigDecimal;

import io.github.anismelow.arelu.materiaprima.model.UnidadMedida;

public record LineaIngredienteResponse(
        Long ingredienteId,
        String nombre,
        BigDecimal cantidad,
        UnidadMedida unidad,
        BigDecimal precioPorUnidadBase,
        BigDecimal importe
) {
}
