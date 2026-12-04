package io.github.anismelow.arelu.configuracion.service;

import io.github.anismelow.arelu.shared.exception.ConflictoException;
import io.github.anismelow.arelu.shared.exception.RecursoNoEncontradoException;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.anismelow.arelu.configuracion.dto.ConceptoPorDefectoRequest;
import io.github.anismelow.arelu.configuracion.dto.ConceptoPorDefectoResponse;
import io.github.anismelow.arelu.configuracion.model.ConceptoPorDefecto;
import io.github.anismelow.arelu.configuracion.repository.ConceptoPorDefectoRepository;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ConceptoPorDefectoService {

    private final ConceptoPorDefectoRepository conceptoPorDefectoRepository;

    public List<ConceptoPorDefectoResponse> listar() {
        return conceptoPorDefectoRepository.findAllByOrderByNombreAsc().stream()
                .map(ConceptoPorDefectoResponse::from)
                .toList();
    }

    @Transactional
    public ConceptoPorDefectoResponse crear(ConceptoPorDefectoRequest request) {
        String nombre = request.nombre().trim();
        if (conceptoPorDefectoRepository.existePorNombre(nombre)) {
            throw new ConflictoException("Ya existe un concepto llamado " + nombre);
        }
        ConceptoPorDefecto guardado = conceptoPorDefectoRepository
                .save(new ConceptoPorDefecto(nombre, request.importe()));
        return ConceptoPorDefectoResponse.from(guardado);
    }

    @Transactional
    public ConceptoPorDefectoResponse actualizar(Long id, ConceptoPorDefectoRequest request) {
        ConceptoPorDefecto concepto = buscarPorId(id);
        String nombre = request.nombre().trim();

        if (conceptoPorDefectoRepository.existePorNombreEnOtro(nombre, id)) {
            throw new ConflictoException("Ya existe un concepto llamado " + nombre);
        }

        concepto.actualizar(nombre, request.importe());

        // DEVOLVER
        return ConceptoPorDefectoResponse.from(concepto);
    }

    @Transactional
    public void borrar(Long id) {
        ConceptoPorDefecto concepto = buscarPorId(id);

        // EJECUTAR: borrarlo de verdad
        conceptoPorDefectoRepository.delete(concepto);
    }

    private ConceptoPorDefecto buscarPorId(Long id) {

        return conceptoPorDefectoRepository.findById(id).orElseThrow(
                () -> new RecursoNoEncontradoException("No existe el concepto con el id: " + id));

    }
}
