package io.github.anismelow.arelu.auth.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

import io.github.anismelow.arelu.shared.exception.RecursoNoEncontradoException;
import io.github.anismelow.arelu.usuario.model.Rol;
import io.github.anismelow.arelu.usuario.model.Usuario;
import io.github.anismelow.arelu.usuario.repository.UsuarioRepository;


@ExtendWith(MockitoExtension.class)
class UsuarioDetailsServiceTest {

    @Mock
    private UsuarioRepository usuarioRepository;

    @InjectMocks
    private UsuarioDetailsService usuarioDetailsService;

    @Test
    void traduceUnUsuarioActivo() {
        Usuario usuario = new Usuario("arelis","hash-falso",Rol.SUB_ADMIN);
        when(usuarioRepository.buscarPorNombre("arelis")).thenReturn(Optional.of(usuario));
        UserDetails detalles =  usuarioDetailsService.loadUserByUsername("arelis");
        assertThat(detalles.getUsername()).isEqualTo("arelis");
        assertThat(detalles.getPassword()).isEqualTo("hash-falso");
        assertThat(detalles.isEnabled()).isTrue();
        assertThat(detalles.getAuthorities())
            .extracting(GrantedAuthority::getAuthority)
            .contains("ROLE_SUB_ADMIN");
    }

    @Test
    void unUsuarioDesactivadoQuedaDeshabilitado() {
        Usuario usuario = new Usuario("arelis","hash-falso",Rol.SUB_ADMIN);
        usuario.desactivar();
        when(usuarioRepository.buscarPorNombre("arelis")).thenReturn(Optional.of(usuario));
        UserDetails detalles =  usuarioDetailsService.loadUserByUsername("arelis");
        assertThat(detalles.isEnabled()).isFalse();

    }

    @Test
    void lanzaUsernameNotFoundSiNoExiste() {
       when(usuarioRepository.buscarPorNombre("fantasma")).thenReturn(Optional.empty());
       assertThatThrownBy(()-> usuarioDetailsService.loadUserByUsername("fantasma")).isInstanceOf(UsernameNotFoundException.class);
    }
}