package io.github.anismelow.arelu.materiaprima.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import io.github.anismelow.arelu.materiaprima.model.Ingrediente;

public interface IngredienteRepository extends JpaRepository<Ingrediente, Long> {
    boolean existsByNombreIgnoreCase(String nombre);

    List<Ingrediente> findAllByOrderByNombreAsc();

    /** Al renombrar: ¿OTRO ingrediente (con distinto id) ya se llama así? */
    @Query("select count(i) > 0 from Ingrediente i where lower(i.nombre) = lower(:nombre) and i.id <> :id")
    boolean existePorNombreEnOtro(@Param("nombre") String nombre, @Param("id") Long id);

}
