package io.github.anismelow.arelu.configuracion.model;

import java.math.BigDecimal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "concepto_por_defecto")                  
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ConceptoPorDefecto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)  
    private Long id;

    @Column(nullable = false, length = 100)
    private String nombre;

    @Column(nullable = false, precision = 10, scale = 2)  
    private BigDecimal importe;

    public ConceptoPorDefecto(String nombre, BigDecimal importe) {
        this.nombre = nombre;
        this.importe = importe;
    }

    public void actualizar(String nombre, BigDecimal importe) {
        // EJECUTAR: guardar los dos valores nuevos
        this.nombre = nombre;
        this.importe = importe;
    }
}