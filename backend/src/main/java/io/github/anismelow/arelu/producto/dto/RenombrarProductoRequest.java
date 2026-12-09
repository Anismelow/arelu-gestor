package io.github.anismelow.arelu.producto.dto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RenombrarProductoRequest(
    @NotBlank(message = "El nombre es obligatorio") @Size(max = 100, message = "El nombre no puede superar los 100 caracteres") String nombre

) {

}
