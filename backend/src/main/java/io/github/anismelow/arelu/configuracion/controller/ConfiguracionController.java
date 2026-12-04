package io.github.anismelow.arelu.configuracion.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.github.anismelow.arelu.configuracion.dto.ConfiguracionRequest;
import io.github.anismelow.arelu.configuracion.dto.ConfiguracionResponse;
import io.github.anismelow.arelu.configuracion.service.ConfiguracionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/configuracion")     
@RequiredArgsConstructor
public class ConfiguracionController {

    private final ConfiguracionService configuracionService;

    @GetMapping 
    public ConfiguracionResponse obtener(){
        return  configuracionService.obtener();
    }

    @PutMapping 
    public ConfiguracionResponse actualizar(@Valid @RequestBody ConfiguracionRequest request){
        return configuracionService.actualizar(request);

    }



}
