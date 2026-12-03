package io.github.anismelow.arelu.configuracion.model;

import java.math.BigDecimal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "configuracion")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Configuracion {

    /** La única fila que existe (la crea la migración V5). */
    public static final Long ID = 1L;

    @Id
    private Long id;

    @Column(name = "precio_hora", nullable = false, precision = 10, scale = 2)
    private BigDecimal precioHora;

    @Column(name = "margen_porcentaje", nullable = false, precision = 5, scale = 2)
    private BigDecimal margenPorcentaje;

    public void actualizar(BigDecimal precioHora, BigDecimal margenPorcentaje) {
        // EJECUTAR: guardar los dos valores nuevos
        this.precioHora = precioHora;
        this.margenPorcentaje = margenPorcentaje;
    }
}