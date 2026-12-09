package io.github.anismelow.arelu.receta.repository;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import io.github.anismelow.arelu.materiaprima.model.Ingrediente;
import io.github.anismelow.arelu.materiaprima.model.TipoMedida;
import io.github.anismelow.arelu.materiaprima.model.UnidadMedida;
import io.github.anismelow.arelu.materiaprima.repository.IngredienteRepository;
import io.github.anismelow.arelu.producto.model.Producto;
import io.github.anismelow.arelu.producto.model.UnidadVenta;
import io.github.anismelow.arelu.producto.repository.ProductoRepository;
import io.github.anismelow.arelu.receta.model.Receta;
import jakarta.persistence.EntityManager;

/** Contra PostgreSQL de verdad: cascade, orphanRemoval y el EntityGraph solo se ven aquí. */
@SpringBootTest
@Transactional
class RecetaRepositoryTest {

    @Autowired
    private RecetaRepository recetaRepository;

    @Autowired
    private ProductoRepository productoRepository;

    @Autowired
    private IngredienteRepository ingredienteRepository;

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    /** Una receta guardada con 3 líneas (el azúcar dos veces: masa y frosting). Devuelve su id. */
    private Long guardarReceta() {
        Producto galletas = productoRepository.save(new Producto("Galletas Prueba Zeta", UnidadVenta.UNIDADES));
        Ingrediente harina = ingredienteRepository.save(new Ingrediente("Harina Prueba Zeta", TipoMedida.PESO));
        Ingrediente azucar = ingredienteRepository.save(new Ingrediente("Azucar Prueba Zeta", TipoMedida.PESO));

        Receta receta = new Receta("Receta Prueba Zeta", galletas, 12);
        receta.anadirIngrediente(harina, new BigDecimal("300"), UnidadMedida.GRAMO);
        receta.anadirIngrediente(azucar, new BigDecimal("150"), UnidadMedida.GRAMO);
        receta.anadirIngrediente(azucar, new BigDecimal("50"), UnidadMedida.GRAMO);
        Long id = recetaRepository.saveAndFlush(receta).getId();

        // Olvidar lo que hay en memoria: lo siguiente se lee DE POSTGRESQL
        entityManager.clear();
        return id;
    }

    private int lineasDe(Long recetaId) {
        return jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM receta_ingrediente WHERE receta_id = ?", Integer.class, recetaId);
    }

    @Test
    void guardaLaRecetaYLaLeeConSusLineasEnOrden() {
        Long id = guardarReceta();

        Receta leida = recetaRepository.findConIngredientesById(id).orElseThrow();

        assertThat(leida.getProducto().getNombre()).isEqualTo("Galletas Prueba Zeta");
        assertThat(leida.getIngredientes())
                .extracting(linea -> linea.getIngrediente().getNombre())
                .containsExactly("Harina Prueba Zeta", "Azucar Prueba Zeta", "Azucar Prueba Zeta");
    }

    @Test
    void alReemplazarLasLineasSeBorranLasViejas() {
        // PREPARAR
        Long id = guardarReceta();
        Receta receta = recetaRepository.findConIngredientesById(id).orElseThrow();
        Ingrediente harina = receta.getIngredientes().get(0).getIngrediente();

        // EJECUTAR: vaciar y dejar una sola línea (como hace el servicio al editar)
        receta.vaciarIngredientes();
        receta.anadirIngrediente(harina, new BigDecimal("500"), UnidadMedida.GRAMO);
        entityManager.flush();

        // COMPROBAR: orphanRemoval ha borrado las 3 viejas
        assertThat(lineasDe(id)).isEqualTo(1);
    }

    @Test
    void alBorrarLaRecetaSeBorranSusLineas() {
        Long id = guardarReceta();

        recetaRepository.delete(recetaRepository.findConIngredientesById(id).orElseThrow());
        entityManager.flush();

        assertThat(lineasDe(id)).isZero();
    }
}
