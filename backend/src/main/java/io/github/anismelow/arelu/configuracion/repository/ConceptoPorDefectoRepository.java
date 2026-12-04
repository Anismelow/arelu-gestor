package io.github.anismelow.arelu.configuracion.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import io.github.anismelow.arelu.configuracion.model.ConceptoPorDefecto;

public interface ConceptoPorDefectoRepository extends  JpaRepository<ConceptoPorDefecto, Long>{

    @Query("select count(c) > 0 from ConceptoPorDefecto c where lower(c.nombre) = lower(:nombre)")
    boolean existePorNombre(@Param ("nombre") String nombre);

    @Query("select count(c) > 0 from ConceptoPorDefecto c where lower(c.nombre) = lower(:nombre) and c.id  <>:id")
    boolean existePorNombreEnOtro(@Param("nombre") String nombre, @Param("id") Long id);

    List<ConceptoPorDefecto> findAllByOrderByNombreAsc();

}
