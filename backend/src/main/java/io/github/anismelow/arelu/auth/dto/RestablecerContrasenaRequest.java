package io.github.anismelow.arelu.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RestablecerContrasenaRequest(
        @NotBlank(message = "El código es obligatorio") String codigo,

        @NotBlank(message = "La contraseña es obligatoria") @Size(min = 10, max = 72, message = "La contraseña debe tener entre {min} y {max} caracteres") String nuevaContrasena) {

    @Override
    public String toString() {
        return "RestablecerContrasenaRequest[codigo=****, nuevaContrasena=****]";
    }
}