package io.github.anismelow.arelu.configuracion.service;


import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.anismelow.arelu.configuracion.dto.ConfiguracionRequest;
import io.github.anismelow.arelu.configuracion.dto.ConfiguracionResponse;
import io.github.anismelow.arelu.configuracion.model.Configuracion;
import io.github.anismelow.arelu.configuracion.repository.ConfiguracionRepository;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ConfiguracionService {

    private final ConfiguracionRepository configuracionRepository;

    public ConfiguracionResponse obtener() {
        // EJECUTAR: cargar la fila única y convertirla en DTO
        return ConfiguracionResponse.from(cargar());
    }

    @Transactional
    public ConfiguracionResponse actualizar(ConfiguracionRequest request) {
        // PREPARAR: cargar la fila única
        Configuracion configuracion = cargar();

        // EJECUTAR: cambiar los dos valores (sin save: dirty checking)
        configuracion.actualizar(request.precioHora(),request.margenPorcentaje());

        // DEVOLVER: cómo ha quedado
        return ConfiguracionResponse.from(configuracion);
    }

    private Configuracion cargar() {
        // PREPARAR: buscar la fila con el id de la constante
        // Si no existe → es un fallo NUESTRO (falta la migración), no del usuario
        return configuracionRepository.findById(Configuracion.ID)
                .orElseThrow(() -> new IllegalStateException(
                        "No existe la fila de configuración: debería crearla la migración V5"));
    }
}