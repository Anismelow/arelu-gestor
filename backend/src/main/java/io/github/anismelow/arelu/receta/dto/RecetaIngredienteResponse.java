package io.github.anismelow.arelu.receta.dto;

import java.math.BigDecimal;

import io.github.anismelow.arelu.materiaprima.model.Ingrediente;
import io.github.anismelow.arelu.materiaprima.model.TipoMedida;
import io.github.anismelow.arelu.materiaprima.model.UnidadMedida;
import io.github.anismelow.arelu.receta.model.RecetaIngrediente;

/** activo: si el ingrediente se retiró después, la pantalla lo puede avisar. */
public record RecetaIngredienteResponse(
        Long ingredienteId,
        String nombre,
        TipoMedida tipoMedida,
        boolean activo,
        BigDecimal cantidad,
        UnidadMedida unidad
) {
    public static RecetaIngredienteResponse from(RecetaIngrediente linea) {
        Ingrediente ingrediente = linea.getIngrediente();
        return new RecetaIngredienteResponse(ingrediente.getId(), ingrediente.getNombre(),
                ingrediente.getTipoMedida(), ingrediente.isActivo(), linea.getCantidad(), linea.getUnidad());
    }
}
