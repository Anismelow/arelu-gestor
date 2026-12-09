package io.github.anismelow.arelu.receta.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import io.github.anismelow.arelu.receta.model.Receta;

public interface RecetaRepository extends JpaRepository<Receta, Long> {

    /**
     * Las recetas CON su producto, sus líneas y el ingrediente de cada línea, en UNA consulta.
     * Sin el EntityGraph serían 1 + N + N·L consultas (el problema N+1).
     */
    @EntityGraph(attributePaths = {"producto", "ingredientes", "ingredientes.ingrediente"})
    List<Receta> findAllByOrderByNombreAsc();

    /** "Con ingredientes" es solo el nombre: lo que importa es el EntityGraph. */
    @EntityGraph(attributePaths = {"producto", "ingredientes", "ingredientes.ingrediente"})
    Optional<Receta> findConIngredientesById(Long id);

    @Query("select count(r) > 0 from Receta r where lower(r.nombre) = lower(:nombre)")
    boolean existePorNombre(@Param("nombre") String nombre);

    /** Al editar: ¿OTRA receta (con distinto id) ya se llama así? */
    @Query("select count(r) > 0 from Receta r where lower(r.nombre) = lower(:nombre) and r.id <> :id")
    boolean existePorNombreEnOtra(@Param("nombre") String nombre, @Param("id") Long id);
}
