package io.github.anismelow.arelu.configuracion.dto;

import java.math.BigDecimal;

import io.github.anismelow.arelu.configuracion.model.ConceptoPorDefecto;

public record ConceptoPorDefectoResponse(Long id, String nombre, BigDecimal importe) {

    public static ConceptoPorDefectoResponse from(ConceptoPorDefecto concepto) {
        return new ConceptoPorDefectoResponse(
                concepto.getId(),
                concepto.getNombre(),
                concepto.getImporte()
        );
    }
}