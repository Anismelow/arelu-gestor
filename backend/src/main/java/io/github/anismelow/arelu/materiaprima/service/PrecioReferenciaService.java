package io.github.anismelow.arelu.materiaprima.service;

import java.math.BigDecimal;
import java.util.Comparator;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.anismelow.arelu.materiaprima.dto.PrecioReferencia;
import io.github.anismelow.arelu.materiaprima.model.Compra;
import io.github.anismelow.arelu.materiaprima.model.Ingrediente;
import io.github.anismelow.arelu.materiaprima.repository.CompraRepository;
import io.github.anismelow.arelu.shared.exception.ReglaNegocioException;
import lombok.RequiredArgsConstructor;

/**
 * La regla de precios vive aquí, en materia prima, que es donde están las compras.
 * La calculadora solo pregunta "¿cuánto vale 1 g de harina?".
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PrecioReferenciaService {

    private final IngredienteService ingredienteService;
    private final CompraRepository compraRepository;

    /**
     * Precio para presupuestar: el MÁS CARO de las 3 últimas compras.
     * Protege de las subidas recientes sin "recordar" para siempre un precio viejo.
     */
    public PrecioReferencia de(Long ingredienteId) {
        // PREPARAR: el ingrediente tiene que existir (404) y estar en uso
        Ingrediente ingrediente = ingredienteService.buscarPorId(ingredienteId);
        if (!ingrediente.isActivo()) {
            throw new ReglaNegocioException(ingrediente.getNombre()
                    + " está retirado: vuelve a activarlo para usarlo en un presupuesto");
        }

        // EJECUTAR: de sus 3 últimas compras (índice de la V1: O(log n)), el precio por g/ml/ud más alto
        BigDecimal masCaro = compraRepository.findTop3ByIngredienteIdOrderByFechaDescIdDesc(ingredienteId).stream()
                .map(Compra::precioPorUnidadBase)
                .max(Comparator.naturalOrder()) // compareTo, nunca equals, con BigDecimal
                .orElseThrow(() -> new ReglaNegocioException(
                        "No hay compras de " + ingrediente.getNombre() + ": registra una para saber lo que cuesta"));

        return new PrecioReferencia(ingrediente.getId(), ingrediente.getNombre(), ingrediente.getTipoMedida(), masCaro);
    }
}
