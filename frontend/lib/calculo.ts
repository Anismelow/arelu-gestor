"use client";

import { useEffect, useRef, useState } from "react";

import { api, ApiError } from "./api";
import type { Presupuesto } from "./tipos";

/** Lo mismo que PresupuestoRequest en Java. */
export type PeticionPresupuesto = {
  productos: {
    productoId: number;
    cantidad: number | null;
    ingredientes: { ingredienteId: number; cantidad: number; unidad: string }[];
  }[];
  conceptos: { nombre: string; importe: number | null }[];
  horas: number;
  precioHora: number | null;
  margenPorcentaje: number | null;
};

function mensajeDeCalculo(error: unknown): string {
  if (error instanceof ApiError) {
    // En un error de validación, el primer campo que falla dice más que "hay campos no válidos"
    const primero = error.errores ? Object.values(error.errores)[0] : undefined;
    return primero ?? error.message;
  }
  return "No hay conexión con el servidor.";
}

/**
 * Calcula EN EL BACKEND cada vez que cambia la petición, esperando 350 ms a que se deje de teclear (debounce).
 * Las respuestas que llegan tarde (de una petición vieja) se descartan.
 *
 * peticion: el JSON en texto (así compararlo es comparar dos strings). null = no hay nada que calcular.
 * contexto: lo que hace falta para casar la respuesta con la pantalla (qué fila es cada línea);
 *           se guarda JUNTO al resultado, porque tiene que ser el de ESA petición, no el de ahora.
 */
export function useCalculoEnVivo<C>(peticion: string | null, contexto: C) {
  const [resultado, setResultado] = useState<{ datos: Presupuesto; contexto: C } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [calculada, setCalculada] = useState<string | null>(null);
  const ultima = useRef<string | null>(null);

  useEffect(() => {
    ultima.current = peticion;
    if (peticion === null) return;
    const temporizador = setTimeout(() => {
      api<Presupuesto>("/api/presupuestos/calcular", "POST", JSON.parse(peticion))
        .then((datos) => {
          if (ultima.current !== peticion) return; // llegó tarde: ya hay otra más nueva
          setResultado({ datos, contexto });
          setError(null);
          setCalculada(peticion);
        })
        .catch((e) => {
          if (ultima.current !== peticion) return;
          setError(mensajeDeCalculo(e));
          setCalculada(peticion);
        });
    }, 350);
    return () => clearTimeout(temporizador);
  }, [peticion, contexto]);

  return {
    resultado: peticion === null ? null : resultado,
    error: peticion === null ? null : error,
    calculando: peticion !== null && calculada !== peticion,
  };
}
