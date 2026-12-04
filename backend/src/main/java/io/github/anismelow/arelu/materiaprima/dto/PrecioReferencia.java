package io.github.anismelow.arelu.materiaprima.dto;

import java.math.BigDecimal;

import io.github.anismelow.arelu.materiaprima.model.TipoMedida;

/** Lo que vale 1 g, 1 ml o 1 ud de un ingrediente para presupuestar. */
public record PrecioReferencia(Long ingredienteId, String nombre, TipoMedida tipoMedida, BigDecimal precioPorUnidadBase) {
}
