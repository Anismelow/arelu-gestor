package io.github.anismelow.arelu.receta.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.anismelow.arelu.materiaprima.service.IngredienteService;
import io.github.anismelow.arelu.producto.model.Producto;
import io.github.anismelow.arelu.producto.service.ProductoService;
import io.github.anismelow.arelu.receta.dto.RecetaIngredienteRequest;
import io.github.anismelow.arelu.receta.dto.RecetaRequest;
import io.github.anismelow.arelu.receta.dto.RecetaResponse;
import io.github.anismelow.arelu.receta.model.Receta;
import io.github.anismelow.arelu.receta.repository.RecetaRepository;
import io.github.anismelow.arelu.shared.exception.ConflictoException;
import io.github.anismelow.arelu.shared.exception.RecursoNoEncontradoException;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RecetaService {

    private final RecetaRepository recetaRepository;
    private final ProductoService productoService;
    private final IngredienteService ingredienteService;

    /** Con sus líneas: la calculadora las necesita para "usar una receta" sin pedir cada una aparte. */
    public List<RecetaResponse> listar() {
        return recetaRepository.findAllByOrderByNombreAsc().stream()
                .map(RecetaResponse::from)
                .toList();
    }

    public RecetaResponse obtener(Long id) {
        return RecetaResponse.from(buscarPorId(id));
    }

    @Transactional
    public RecetaResponse crear(RecetaRequest request) {
        // PREPARAR
        String nombre = request.nombre().trim();

        // COMPROBAR: nombre repetido → 409
        if (recetaRepository.existePorNombre(nombre)) {
            throw new ConflictoException("Ya existe una receta llamada " + nombre);
        }

        // EJECUTAR: el producto (404 si no existe; 400 si está retirado, lo dice la entidad) y sus líneas
        Producto producto = productoService.buscarPorId(request.productoId());
        Receta receta = new Receta(nombre, producto, request.rendimiento());
        anadirIngredientes(receta, request.ingredientes());

        // cascade = ALL: al guardar la receta se guardan también sus líneas
        return RecetaResponse.from(recetaRepository.save(receta));
    }

    @Transactional
    public RecetaResponse actualizar(Long id, RecetaRequest request) {
        // PREPARAR
        Receta receta = buscarPorId(id);
        String nombre = request.nombre().trim();

        // COMPROBAR: ¿OTRA receta ya se llama así? → 409
        if (recetaRepository.existePorNombreEnOtra(nombre, id)) {
            throw new ConflictoException("Ya existe una receta llamada " + nombre);
        }

        // EJECUTAR (sin save: dirty checking). Las líneas se reemplazan enteras:
        // es más simple y seguro que averiguar cuál cambió, y una receta tiene pocas
        Producto producto = productoService.buscarPorId(request.productoId());
        receta.actualizar(nombre, producto, request.rendimiento());
        receta.vaciarIngredientes();
        anadirIngredientes(receta, request.ingredientes());

        return RecetaResponse.from(receta);
    }

    /** Se puede borrar sin miedo: los pedidos COPIAN lo que gastan, no apuntan a la receta. */
    @Transactional
    public void borrar(Long id) {
        recetaRepository.delete(buscarPorId(id));
    }

    private void anadirIngredientes(Receta receta, List<RecetaIngredienteRequest> lineas) {
        // Un ingrediente repetido (azúcar en la masa y en el frosting) se busca una vez:
        // Hibernate lo tiene ya en memoria (caché de primer nivel) y no repite la consulta
        lineas.forEach(linea -> receta.anadirIngrediente(
                ingredienteService.buscarPorId(linea.ingredienteId()), linea.cantidad(), linea.unidad()));
    }

    private Receta buscarPorId(Long id) {
        return recetaRepository.findConIngredientesById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe la receta con id " + id));
    }
}
