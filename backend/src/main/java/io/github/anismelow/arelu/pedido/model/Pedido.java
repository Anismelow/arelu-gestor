package io.github.anismelow.arelu.pedido.model;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

import io.github.anismelow.arelu.producto.model.Producto;
import io.github.anismelow.arelu.shared.exception.ReglaNegocioException;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** Un presupuesto que el cliente ha aceptado. Es la raíz de sus productos. */
@Entity
@Table(name = "pedido")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Pedido {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "cliente_nombre", nullable = false, length = 100)
    private String clienteNombre;

    @Column(name = "cliente_telefono", length = 30)
    private String clienteTelefono;

    @Column(name = "fecha_entrega", nullable = false)
    private LocalDate fechaEntrega;

    @Column(name = "lugar_entrega", length = 100)
    private String lugarEntrega;

    @Column(length = 500)
    private String notas;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EstadoPedido estado;

    @Embedded
    private Desglose desglose;

    @Column(name = "precio_final", nullable = false, precision = 10, scale = 2)
    private BigDecimal precioFinal;

    @Column(precision = 10, scale = 2)
    private BigDecimal anticipo;

    @Column(name = "creado_en", nullable = false)
    private Instant creadoEn;

    @OneToMany(mappedBy = "pedido", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id")
    private List<PedidoProducto> productos = new ArrayList<>();

    public Pedido(DatosPedido datos, Desglose desglose, Instant creadoEn) {
        aplicar(datos);
        this.desglose = desglose;
        this.estado = EstadoPedido.PENDIENTE;
        this.creadoEn = creadoEn;
    }

    /** Corregir el teléfono, cambiar la fecha o el precio acordado (63 → 65). */
    public void actualizar(DatosPedido datos) {
        if (estado == EstadoPedido.CANCELADO) {
            throw new ReglaNegocioException("Un pedido cancelado ya no se puede cambiar");
        }
        aplicar(datos);
    }

    public void anadirProducto(Producto producto, int cantidad, String saborBizcocho, String relleno,
                               String decoracion, BigDecimal costeIngredientes) {
        productos.add(new PedidoProducto(this, producto, cantidad, saborBizcocho, relleno, decoracion,
                costeIngredientes));
    }

    /** Entregado = vendido: es lo que contará el informe de ventas. */
    public void entregar() {
        comprobarPendiente("entregar");
        this.estado = EstadoPedido.ENTREGADO;
    }

    /** No se borra: así queda constancia de las cancelaciones. */
    public void cancelar() {
        comprobarPendiente("cancelar");
        this.estado = EstadoPedido.CANCELADO;
    }

    /** Lo que falta por cobrar. Se calcula, no se guarda: así nunca se descuadra. */
    public BigDecimal pendienteDeCobro() {
        return anticipo == null ? precioFinal : precioFinal.subtract(anticipo);
    }

    /** Lo que se gana DE VERDAD: con el precio acordado, no con el sugerido. Puede ser negativo. */
    public BigDecimal beneficio() {
        return precioFinal.subtract(desglose.getCosteTotal());
    }

    public List<PedidoProducto> getProductos() {
        return Collections.unmodifiableList(productos);
    }

    /** Las reglas de los datos en UN sitio: valen igual al crear que al editar. */
    private void aplicar(DatosPedido datos) {
        if (datos.precioFinal().signum() <= 0) {
            throw new ReglaNegocioException("El precio final tiene que ser mayor que 0");
        }
        if (datos.anticipo() != null && datos.anticipo().compareTo(datos.precioFinal()) > 0) {
            throw new ReglaNegocioException("El anticipo no puede ser mayor que el precio final");
        }
        this.clienteNombre = datos.clienteNombre();
        this.clienteTelefono = datos.clienteTelefono();
        this.fechaEntrega = datos.fechaEntrega();
        this.lugarEntrega = datos.lugarEntrega();
        this.notas = datos.notas();
        this.precioFinal = datos.precioFinal();
        this.anticipo = datos.anticipo();
    }

    private void comprobarPendiente(String accion) {
        if (estado != EstadoPedido.PENDIENTE) {
            throw new ReglaNegocioException("Solo se puede " + accion + " un pedido pendiente, y este está "
                    + estado.name().toLowerCase());
        }
    }
}
