package io.github.anismelow.arelu.receta.model;

import java.math.BigDecimal;

import io.github.anismelow.arelu.materiaprima.model.Ingrediente;
import io.github.anismelow.arelu.materiaprima.model.UnidadMedida;
import io.github.anismelow.arelu.shared.exception.ReglaNegocioException;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** Una línea de la receta: "250 g de mantequilla". */
@Entity
@Table(name = "receta_ingrediente")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class RecetaIngrediente {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "receta_id", nullable = false)
    private Receta receta;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ingrediente_id", nullable = false)
    private Ingrediente ingrediente;

    @Column(nullable = false, precision = 10, scale = 3)
    private BigDecimal cantidad;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private UnidadMedida unidad;

    /** Sin public: solo la Receta crea sus líneas (Receta.anadirIngrediente). */
    RecetaIngrediente(Receta receta, Ingrediente ingrediente, BigDecimal cantidad, UnidadMedida unidad) {
        // Las mismas reglas que una compra: ni ingredientes retirados ni "litros de harina"
        if (!ingrediente.isActivo()) {
            throw new ReglaNegocioException(ingrediente.getNombre()
                    + " está retirado: vuelve a activarlo para usarlo en una receta");
        }
        if (!unidad.esCompatibleCon(ingrediente.getTipoMedida())) {
            throw new ReglaNegocioException("La unidad " + unidad + " no sirve para "
                    + ingrediente.getNombre() + ", que se mide por " + ingrediente.getTipoMedida());
        }
        this.receta = receta;
        this.ingrediente = ingrediente;
        this.cantidad = cantidad;
        this.unidad = unidad;
    }
}
