package io.github.anismelow.arelu.pedido.model;

import java.math.BigDecimal;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * La "foto" de la calculadora en el momento de crear el pedido.
 * @Embeddable: no es una tabla aparte, son columnas de la tabla pedido agrupadas en un objeto.
 * No tiene setters ni métodos que lo cambien: una foto no se retoca.
 */
@Embeddable
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class Desglose {

    @Column(name = "total_ingredientes", nullable = false, precision = 10, scale = 2)
    private BigDecimal totalIngredientes;

    @Column(name = "total_conceptos", nullable = false, precision = 10, scale = 2)
    private BigDecimal totalConceptos;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal horas;

    @Column(name = "precio_hora", nullable = false, precision = 10, scale = 2)
    private BigDecimal precioHora;

    @Column(name = "mano_de_obra", nullable = false, precision = 10, scale = 2)
    private BigDecimal manoDeObra;

    @Column(name = "coste_total", nullable = false, precision = 10, scale = 2)
    private BigDecimal costeTotal;

    @Column(name = "margen_porcentaje", nullable = false, precision = 5, scale = 2)
    private BigDecimal margenPorcentaje;

    @Column(name = "precio_sugerido", nullable = false, precision = 10, scale = 2)
    private BigDecimal precioSugerido;
}
