package io.github.anismelow.arelu.receta.model;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

import io.github.anismelow.arelu.materiaprima.model.Ingrediente;
import io.github.anismelow.arelu.materiaprima.model.UnidadMedida;
import io.github.anismelow.arelu.producto.model.Producto;
import io.github.anismelow.arelu.shared.exception.ReglaNegocioException;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * La base de un producto: "galletas red velvet, para 12 unidades, llevan esto".
 * Es la RAÍZ de sus líneas: solo se tocan a través de ella (añadir, vaciar), nunca sueltas.
 */
@Entity
@Table(name = "receta")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Receta {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String nombre;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "producto_id", nullable = false)
    private Producto producto;

    /** Para cuántas personas o unidades sale (según el producto). */
    @Column(nullable = false)
    private int rendimiento;

    /** cascade: se guardan y borran con la receta. orphanRemoval: la línea que se quita de la lista, se borra. */
    @OneToMany(mappedBy = "receta", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id")
    private List<RecetaIngrediente> ingredientes = new ArrayList<>();

    public Receta(String nombre, Producto producto, int rendimiento) {
        comprobarProducto(producto);
        this.nombre = nombre;
        this.producto = producto;
        this.rendimiento = rendimiento;
    }

    public void actualizar(String nombre, Producto producto, int rendimiento) {
        comprobarProducto(producto);
        this.nombre = nombre;
        this.producto = producto;
        this.rendimiento = rendimiento;
    }

    public void anadirIngrediente(Ingrediente ingrediente, BigDecimal cantidad, UnidadMedida unidad) {
        ingredientes.add(new RecetaIngrediente(this, ingrediente, cantidad, unidad));
    }

    /** Al editar se reemplazan todas las líneas: las viejas se borran solas (orphanRemoval). */
    public void vaciarIngredientes() {
        ingredientes.clear();
    }

    /** De solo lectura: si alguien pudiera hacer getIngredientes().add(...), se saltaría las reglas. */
    public List<RecetaIngrediente> getIngredientes() {
        return Collections.unmodifiableList(ingredientes);
    }

    private static void comprobarProducto(Producto producto) {
        if (!producto.isActivo()) {
            throw new ReglaNegocioException(producto.getNombre() + " está retirado: no se le pueden poner recetas");
        }
    }
}
