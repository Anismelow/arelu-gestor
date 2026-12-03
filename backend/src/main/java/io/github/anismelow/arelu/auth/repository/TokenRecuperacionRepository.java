package io.github.anismelow.arelu.auth.repository;

import java.time.Instant;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import io.github.anismelow.arelu.auth.model.TokenRecuperacion;
import io.github.anismelow.arelu.usuario.model.Usuario;

public interface TokenRecuperacionRepository extends JpaRepository<TokenRecuperacion, Long > {

    @EntityGraph(attributePaths = "usuario")
    Optional<TokenRecuperacion> findByTokenHash(String tokenHash);

    @Modifying
    @Query("update TokenRecuperacion t set t.usadoEn = :ahora where t.usuario = :usuario and t.usadoEn is null")
    int anularPendientes(@Param("usuario") Usuario usuario, @Param("ahora") Instant ahora);
}


