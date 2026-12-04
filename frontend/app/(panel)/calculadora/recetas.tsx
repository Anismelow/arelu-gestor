"use client";

import { useState, type FormEvent } from "react";

import { AvisoError, Campo, PieFormulario } from "@/components/formulario";
import { api } from "@/lib/api";
import { CANTIDAD_DE_VENTA, formatearCantidad, leerNumero, NOMBRE_UNIDAD } from "@/lib/formato";
import { useEnvio } from "@/lib/hooks";
import type { LineaParaEnviar } from "@/lib/lineas";
import type { Producto, Receta } from "@/lib/tipos";

/** Un número entero mayor que 0 ("20"), o null. */
function leerEntero(texto: string): number | null {
  const numero = leerNumero(texto);
  return numero !== null && Number.isInteger(numero) && numero > 0 ? numero : null;
}

/**
 * Cargar una receta como BASE de un producto: se escala a las personas o unidades del pedido
 * (receta para 10, pedido para 20 → todo ×2). Luego se puede cambiar o añadir lo que sea distinto.
 */
export function FormularioUsarReceta({
  recetas,
  cantidadActual,
  reemplaza,
  alUsar,
  alCancelar,
}: {
  recetas: Receta[];
  cantidadActual: string;
  /** Si el producto ya tiene ingredientes apuntados, se avisa de que se cambiarán. */
  reemplaza: boolean;
  alUsar: (receta: Receta, cantidad: number) => void;
  alCancelar: () => void;
}) {
  const [recetaId, setRecetaId] = useState(recetas.length === 1 ? String(recetas[0].id) : "");
  const [cantidad, setCantidad] = useState(cantidadActual);
  const receta = recetas.find((r) => String(r.id) === recetaId);

  // Vacío → para las mismas que la receta
  const cantidadUsada = cantidad.trim() === "" ? (receta?.rendimiento ?? null) : leerEntero(cantidad);
  const factor = receta && cantidadUsada ? cantidadUsada / receta.rendimiento : null;
  const palabras = receta ? CANTIDAD_DE_VENTA[receta.unidadVenta] : null;

  // Agrupadas por producto en el desplegable
  const productos = [...new Set(recetas.map((r) => r.productoNombre))].sort((a, b) => a.localeCompare(b, "es"));

  function usar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (receta && cantidadUsada) alUsar(receta, cantidadUsada);
  }

  return (
    <form onSubmit={usar} className="space-y-5" noValidate>
      <Campo etiqueta="Receta">
        <select className="entrada" value={recetaId} onChange={(e) => setRecetaId(e.target.value)}>
          <option value="">Elige una receta</option>
          {productos.map((producto) => (
            <optgroup key={producto} label={producto}>
              {recetas
                .filter((r) => r.productoNombre === producto)
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.nombre}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </Campo>

      {receta && palabras && (
        <>
          <Campo
            etiqueta={`¿Para cuántas ${palabras.plural} es este pedido?`}
            ayuda={`La receta sale para ${receta.rendimiento} ${receta.rendimiento === 1 ? palabras.singular : palabras.plural}.`}
            error={cantidadUsada === null ? "Pon un número entero mayor que 0" : undefined}
          >
            <input
              className="entrada"
              inputMode="numeric"
              placeholder={String(receta.rendimiento)}
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
            />
          </Campo>

          {factor !== null && (
            <div>
              <p className="mb-2 font-semibold">
                {factor === 1 ? "Las cantidades, tal cual:" : `Todas las cantidades × ${formatearCantidad(factor)}:`}
              </p>
              <ul className="grupo">
                {receta.ingredientes.map((linea, i) => (
                  <li key={i} className={`flex justify-between gap-4 px-4 py-2.5 ${linea.activo ? "" : "text-niebla line-through"}`}>
                    <span>{linea.nombre}</span>
                    <span className="tabular-nums">
                      {formatearCantidad(Math.round(linea.cantidad * factor * 1000) / 1000)} {NOMBRE_UNIDAD[linea.unidad]}
                    </span>
                  </li>
                ))}
              </ul>
              {receta.ingredientes.some((l) => !l.activo) && (
                <p className="mt-2 text-[0.95rem] text-niebla">Los tachados están retirados: se dejan fuera.</p>
              )}
            </div>
          )}

          {reemplaza && (
            <p className="text-[0.95rem] text-niebla">Se cambiarán los ingredientes que ya tenías apuntados en este producto.</p>
          )}
        </>
      )}

      <PieFormulario>
        <button type="button" className="boton boton-secundario" onClick={alCancelar}>
          Cancelar
        </button>
        <button type="submit" className="boton" disabled={!receta || cantidadUsada === null}>
          Usar receta
        </button>
      </PieFormulario>
    </form>
  );
}

/** Guardar lo apuntado en un producto como receta, para usarlo de base la próxima vez. */
export function FormularioGuardarReceta({
  producto,
  cantidadActual,
  ingredientes,
  alGuardar,
  alCancelar,
}: {
  producto: Producto;
  cantidadActual: string;
  ingredientes: LineaParaEnviar[];
  alGuardar: (receta: Receta) => void;
  alCancelar: () => void;
}) {
  const [nombre, setNombre] = useState("");
  const [rendimiento, setRendimiento] = useState(cantidadActual);
  const { enviando, error, errores, enviar } = useEnvio();
  const palabras = CANTIDAD_DE_VENTA[producto.unidadVenta];

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    enviar(async () => {
      const receta = await api<Receta>("/api/recetas", "POST", {
        nombre,
        productoId: producto.id,
        rendimiento: leerNumero(rendimiento),
        ingredientes,
      });
      alGuardar(receta);
    });
  }

  return (
    <form onSubmit={guardar} className="space-y-5" noValidate>
      <p className="text-niebla">
        Se guardan los {ingredientes.length} {ingredientes.length === 1 ? "ingrediente" : "ingredientes"} de{" "}
        {producto.nombre.toLowerCase()} con sus cantidades, sin precios: el coste saldrá siempre de tus últimas compras.
      </p>
      <Campo etiqueta="Nombre de la receta" error={errores.nombre}>
        <input
          className="entrada"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Por ejemplo, bizcocho de chocolate"
          autoFocus
          aria-invalid={Boolean(errores.nombre)}
        />
      </Campo>
      <Campo etiqueta={`¿Para cuántas ${palabras.plural} sale?`} error={errores.rendimiento}>
        <input
          className="entrada"
          inputMode="numeric"
          placeholder="Ej. 10"
          value={rendimiento}
          onChange={(e) => setRendimiento(e.target.value)}
          aria-invalid={Boolean(errores.rendimiento)}
        />
      </Campo>
      <AvisoError mensaje={error} />
      <PieFormulario>
        <button type="button" className="boton boton-secundario" onClick={alCancelar}>
          Cancelar
        </button>
        <button type="submit" className="boton" disabled={enviando}>
          {enviando ? "Guardando…" : "Guardar receta"}
        </button>
      </PieFormulario>
    </form>
  );
}
