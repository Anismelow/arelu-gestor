package io.github.anismelow.arelu.materiaprima.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.anismelow.arelu.materiaprima.dto.IngredienteRequest;
import io.github.anismelow.arelu.materiaprima.dto.IngredienteResponse;
import io.github.anismelow.arelu.materiaprima.model.Ingrediente;
import io.github.anismelow.arelu.materiaprima.repository.CompraRepository;
import io.github.anismelow.arelu.materiaprima.repository.IngredienteRepository;
import io.github.anismelow.arelu.shared.exception.ConflictoException;
import io.github.anismelow.arelu.shared.exception.RecursoNoEncontradoException;
import io.github.anismelow.arelu.shared.exception.ReglaNegocioException;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class IngredienteService {

    private final IngredienteRepository ingredienteRepository;
    private final CompraRepository compraRepository;

    public List<IngredienteResponse> listar() {
        return ingredienteRepository.findAllByOrderByNombreAsc().stream()
                .map(IngredienteResponse::from)
                .toList();
    }

    public IngredienteResponse obtener(Long id) {
        return IngredienteResponse.from(buscarPorId(id));
    }

    @Transactional
    public IngredienteResponse crear(IngredienteRequest request) {
        String nombre = request.nombre().trim();
        if (ingredienteRepository.existsByNombreIgnoreCase(nombre)) {
            throw new ConflictoException("Ya existe un ingrediente llamado " + nombre);
        }
        Ingrediente guardado = ingredienteRepository.save(new Ingrediente(nombre, request.tipoMedida()));
        return IngredienteResponse.from(guardado);
    }

    @Transactional
    public IngredienteResponse actualizar(Long id, IngredienteRequest request) {
        // PREPARAR
        Ingrediente ingrediente = buscarPorId(id);
        String nombre = request.nombre().trim();

        // COMPROBAR: ¿OTRO ingrediente ya se llama así? → 409
        if (ingredienteRepository.existePorNombreEnOtro(nombre, id)) {
            throw new ConflictoException("Ya existe un ingrediente llamado " + nombre);
        }
        // COMPROBAR: cambiar la medida con compras dejaría "5 kg" de algo que va por litros → 400
        // (si la medida no cambia, el && ni siquiera hace la consulta)
        boolean cambiaLaMedida = ingrediente.getTipoMedida() != request.tipoMedida();
        if (cambiaLaMedida && compraRepository.existsByIngredienteId(id)) {
            throw new ReglaNegocioException("No se puede cambiar cómo se mide " + ingrediente.getNombre()
                    + " porque ya tiene compras apuntadas");
        }

        // EJECUTAR (sin save: dirty checking)
        ingrediente.actualizar(nombre, request.tipoMedida());
        return IngredienteResponse.from(ingrediente);
    }

    /** Solo si se creó por error: con compras se perdería el historial de precios. */
    @Transactional
    public void borrar(Long id) {
        Ingrediente ingrediente = buscarPorId(id);
        if (compraRepository.existsByIngredienteId(id)) {
            throw new ConflictoException("No se puede borrar " + ingrediente.getNombre()
                    + " porque tiene compras apuntadas. Si ya no lo usas, retíralo.");
        }
        ingredienteRepository.delete(ingrediente);
    }

    /** Ya no se usa: deja de ofrecerse al registrar compras, pero conserva su historial. */
    @Transactional
    public void desactivar(Long id) {
        buscarPorId(id).desactivar();
    }

    @Transactional
    public void activar(Long id) {
        buscarPorId(id).activar();
    }

    /**
     * Una sola regla de "no existe" (404) para todos los que necesitan la entidad:
     * compras y precios (este módulo) y recetas (otro módulo, por eso es public).
     */
    public Ingrediente buscarPorId(Long id) {
        return ingredienteRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el ingrediente con id " + id));
    }

}
