package io.github.anismelow.arelu.producto.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.anismelow.arelu.producto.dto.ProductoRequest;
import io.github.anismelow.arelu.producto.dto.ProductoResponse;
import io.github.anismelow.arelu.producto.model.Producto;
import io.github.anismelow.arelu.producto.repository.ProductoRepository;
import io.github.anismelow.arelu.shared.exception.ConflictoException;
import io.github.anismelow.arelu.shared.exception.RecursoNoEncontradoException;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProductoService {

    private final ProductoRepository productoRepository;

    public List<ProductoResponse> listar() {
        return productoRepository.findAllByOrderByNombreAsc().stream()
                .map(ProductoResponse::from)
                .toList();
    }

    /** Para otros módulos (la calculadora y los pedidos). 404 si no existe. */
    public ProductoResponse obtener(Long id) {
        return productoRepository.findById(id)
                .map(ProductoResponse::from)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el producto con id: " + id));
    }

    @Transactional
    public ProductoResponse crear(ProductoRequest request) {
        String nombre = request.nombre().trim();

        if (productoRepository.existePorNombre(nombre)) {
            throw new ConflictoException(("Ya existe un producto llamado " + nombre));
        }
        Producto guardado = productoRepository.save(new Producto(nombre, request.unidadVenta()));

        return ProductoResponse.from(guardado);
    }

    @Transactional
    public void desactivar(Long id) {
        Producto producto = productoRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el producto con id: " + id ));

        producto.desactivar();
    }

}
