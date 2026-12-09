package io.github.anismelow.arelu.materiaprima.dto;

import io.github.anismelow.arelu.materiaprima.model.Ingrediente;
import io.github.anismelow.arelu.materiaprima.model.TipoMedida;

public record IngredienteResponse(Long id, String nombre, TipoMedida tipoMedida, boolean activo) {

    public static IngredienteResponse from(Ingrediente ingrediente) {
        return new IngredienteResponse(
                ingrediente.getId(),
                ingrediente.getNombre(),
                ingrediente.getTipoMedida(),
                ingrediente.isActivo()
        );
    }
}
