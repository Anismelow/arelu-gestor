package io.github.anismelow.arelu.configuracion.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import io.github.anismelow.arelu.configuracion.model.Configuracion;

public interface ConfiguracionRepository extends JpaRepository<Configuracion, Long> {
}