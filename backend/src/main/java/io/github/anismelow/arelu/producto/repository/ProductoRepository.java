package io.github.anismelow.arelu.producto.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import io.github.anismelow.arelu.producto.model.Producto;

public interface ProductoRepository extends JpaRepository<Producto, Long> {

    @Query("select count(p) > 0 from Producto p where lower(p.nombre) = lower(:nombre)")
    boolean existePorNombre(@Param("nombre") String nombre);

    List<Producto> findAllByOrderByNombreAsc();

    // repository/ProductoRepository.java — debajo de existePorNombre(...)

    /** Al renombrar: ¿OTRO producto (con distinto id) ya se llama así? */
    @Query("select count(p) > 0 from Producto p where lower(p.nombre) = lower(:nombre) and p.id <> :id")
    boolean existePorNombreEnOtro(@Param("nombre") String nombre, @Param("id") Long id);


}