"use client";

import { IconoMas, IconoQuitar } from "./iconos";
import { formatearEuros, NOMBRE_UNIDAD, UNIDADES_POR_TIPO } from "@/lib/formato";
import { lineaVacia, unidadDe, type LineaIngrediente } from "@/lib/lineas";
import type { Ingrediente, UnidadMedida } from "@/lib/tipos";

/**
 * "500 g de harina — 0,60 €": el editor de líneas de la calculadora y de las recetas.
 * No guarda estado propio: recibe las líneas y avisa con la lista nueva (componente controlado).
 */
export function LineasIngredientes({
  lineas,
  ingredientes,
  importes,
  alCambiar,
}: {
  lineas: LineaIngrediente[];
  ingredientes: Ingrediente[];
  /** Lo que cuesta cada línea (por su clave), si ya está calculado. */
  importes?: Map<number, number>;
  alCambiar: (lineas: LineaIngrediente[]) => void;
}) {
  const porId = new Map(ingredientes.map((i) => [String(i.id), i]));

  function cambiar(clave: number, cambios: Partial<LineaIngrediente>) {
    alCambiar(lineas.map((l) => (l.clave === clave ? { ...l, ...cambios } : l)));
  }

  return (
    <>
      <ul>
        {lineas.map((linea) => {
          const ingrediente = porId.get(linea.ingredienteId);
          const tipo = ingrediente?.tipoMedida;
          const unidad = unidadDe(linea, tipo);
          const importe = importes?.get(linea.clave);
          return (
            <li key={linea.clave} className="flex flex-wrap items-center gap-2 border-b border-linea px-4 py-3">
              <select
                className="entrada min-w-0 flex-[1_1_100%] sm:flex-[1_1_0]"
                aria-label="Ingrediente"
                value={linea.ingredienteId}
                onChange={(e) => cambiar(linea.clave, { ingredienteId: e.target.value })}
              >
                <option value="">Elige un ingrediente</option>
                {ingredientes.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.nombre}
                  </option>
                ))}
              </select>
              <input
                className="entrada w-24"
                inputMode="decimal"
                placeholder="Cantidad"
                aria-label={`Cantidad${ingrediente ? ` de ${ingrediente.nombre}` : ""}`}
                value={linea.cantidad}
                onChange={(e) => cambiar(linea.clave, { cantidad: e.target.value })}
              />
              <select
                className="entrada w-20"
                aria-label="Unidad"
                disabled={!tipo}
                value={unidad ?? ""}
                onChange={(e) => cambiar(linea.clave, { unidad: e.target.value as UnidadMedida })}
              >
                {!tipo && <option value="">—</option>}
                {tipo &&
                  UNIDADES_POR_TIPO[tipo].map((u) => (
                    <option key={u} value={u}>
                      {NOMBRE_UNIDAD[u]}
                    </option>
                  ))}
              </select>
              {importes && (
                <span className="ml-auto min-w-16 text-right font-semibold tabular-nums">
                  {importe !== undefined ? formatearEuros(importe) : "—"}
                </span>
              )}
              <button
                type="button"
                className={`grid size-11 place-items-center rounded-xl text-niebla hover:bg-azucar ${importes ? "" : "ml-auto"}`}
                aria-label={`Quitar ${ingrediente?.nombre ?? "esta línea"}`}
                onClick={() => alCambiar(lineas.filter((l) => l.clave !== linea.clave))}
              >
                <IconoQuitar className="size-5" />
              </button>
            </li>
          );
        })}
      </ul>
      <div className="px-4 py-3">
        <button type="button" className="boton boton-secundario" onClick={() => alCambiar([...lineas, lineaVacia()])}>
          <IconoMas className="size-5" />
          Añadir ingrediente
        </button>
      </div>
    </>
  );
}
