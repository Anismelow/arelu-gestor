package io.github.anismelow.arelu.auth.controller;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import io.github.anismelow.arelu.auth.dto.RestablecerContrasenaRequest;
import io.github.anismelow.arelu.auth.dto.SolicitarRecuperacionRequest;
import io.github.anismelow.arelu.auth.service.RecuperacionService;
import org.springframework.web.bind.annotation.RequestBody;   
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class RecuperacionController {
    
    private final RecuperacionService recuperacionService;

    @PostMapping("/recuperar")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void solicitar(@Valid @RequestBody SolicitarRecuperacionRequest request){
        recuperacionService.solicitar(request.email());
    }

    @PostMapping ("/restablecer")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void restablecer(@Valid @RequestBody RestablecerContrasenaRequest request){
        recuperacionService.restablecer(request.codigo(), request.nuevaContrasena());
    }

}
