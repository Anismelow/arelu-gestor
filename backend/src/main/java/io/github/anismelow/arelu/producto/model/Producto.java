package io.github.anismelow.arelu.producto.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "producto")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Producto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String nombre;

    @Enumerated(EnumType.STRING)
    @Column(name = "unidad_venta", nullable = false, length = 20)
    private UnidadVenta unidadVenta;

    @Column(nullable = false)
    private boolean activo;

    public Producto(String nombre, UnidadVenta unidadVenta) {
        this.nombre = nombre;
        this.unidadVenta = unidadVenta;
        this.activo = true;
    }

    public void desactivar() {
        this.activo = false;
    }


    public void renombrar(String nombre){
        this.nombre = nombre;

    }

    public void activar(){
        this.activo = true;
    }

    
}
