package io.github.anismelow.arelu.pedido.model;

import java.math.BigDecimal;

import io.github.anismelow.arelu.producto.model.Producto;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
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

/** "Tarta para 20 personas, bizcocho de chocolate, relleno de frambuesa". */
@Entity
@Table(name = "pedido_producto")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PedidoProducto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pedido_id", nullable = false)
    private Pedido pedido;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "producto_id", nullable = false)
    private Producto producto;

    @Column(nullable = false)
    private int cantidad;

    @Column(name = "sabor_bizcocho", length = 100)
    private String saborBizcocho;

    @Column(length = 100)
    private String relleno;

    @Column(length = 255)
    private String decoracion;

    /** Lo que costaron sus ingredientes ESE día (copia: no cambia si después sube la harina). */
    @Column(name = "coste_ingredientes", nullable = false, precision = 10, scale = 2)
    private BigDecimal costeIngredientes;

    /** Sin public: solo el Pedido crea sus productos (Pedido.anadirProducto). */
    PedidoProducto(Pedido pedido, Producto producto, int cantidad, String saborBizcocho, String relleno,
                   String decoracion, BigDecimal costeIngredientes) {
        this.pedido = pedido;
        this.producto = producto;
        this.cantidad = cantidad;
        this.saborBizcocho = saborBizcocho;
        this.relleno = relleno;
        this.decoracion = decoracion;
        this.costeIngredientes = costeIngredientes;
    }
}
