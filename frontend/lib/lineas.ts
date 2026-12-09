import { leerNumero, numeroATexto, UNIDAD_DE_CONSUMO, UNIDADES_POR_TIPO } from "./formato";
import type { Receta, TipoMedida, UnidadMedida } from "./tipos";

/**
 * Las líneas de ingredientes TAL CUAL se teclean (texto), compartidas por la calculadora y las recetas.
 * Aquí no se calcula ningún precio: eso lo hace el backend.
 */
export type LineaIngrediente = {
  clave: number;
  ingredienteId: string;
  cantidad: string;
  unidad: UnidadMedida | null;
};

/** Lo que se manda al backend: { ingredienteId, cantidad, unidad }. */
export type LineaParaEnviar = { ingredienteId: number; cantidad: number; unidad: UnidadMedida };

let contador = 0;
/**
 * Un identificador estable para cada fila: React lo necesita para no mezclarlas al añadir o quitar.
 * No se usa crypto.randomUUID(): en el móvil por http://192.168… (red de casa) no existe.
 */
export function nuevaClave(): number {
  contador += 1;
  return contador;
}

export function lineaVacia(): LineaIngrediente {
  return { clave: nuevaClave(), ingredienteId: "", cantidad: "", unidad: null };
}

/** Si se cambia de ingrediente, la unidad elegida puede dejar de valer: entonces, la de consumo (g, ml, ud.). */
export function unidadDe(linea: LineaIngrediente, tipo: TipoMedida | undefined): UnidadMedida | null {
  if (!tipo) return null;
  return linea.unidad && UNIDADES_POR_TIPO[tipo].includes(linea.unidad) ? linea.unidad : UNIDAD_DE_CONSUMO[tipo];
}

/**
 * Solo las líneas COMPLETAS (ingrediente elegido y cantidad > 0): una a medio escribir no se manda.
 * Devuelve también sus claves, en el mismo orden, para casar luego la respuesta con cada fila.
 */
export function lineasParaEnviar(lineas: LineaIngrediente[], tipoDe: Map<string, TipoMedida>) {
  const completas = lineas.filter((l) => {
    const cantidad = leerNumero(l.cantidad);
    return l.ingredienteId !== "" && tipoDe.has(l.ingredienteId) && cantidad !== null && cantidad > 0;
  });
  return {
    claves: completas.map((l) => l.clave),
    ingredientes: completas.map(
      (l): LineaParaEnviar => ({
        ingredienteId: Number(l.ingredienteId),
        cantidad: leerNumero(l.cantidad) ?? 0,
        unidad: unidadDe(l, tipoDe.get(l.ingredienteId)) ?? "UNIDAD",
      }),
    ),
  };
}

/**
 * Las líneas de una receta multiplicadas por un factor (receta para 10, pedido para 20 → ×2).
 * Los ingredientes retirados se dejan fuera: no se podrían calcular.
 */
export function lineasDeReceta(receta: Receta, factor: number): LineaIngrediente[] {
  return receta.ingredientes
    .filter((i) => i.activo)
    .map((i) => ({
      clave: nuevaClave(),
      ingredienteId: String(i.ingredienteId),
      // 3 decimales como mucho: los mismos que admite el backend
      cantidad: numeroATexto(Math.round(i.cantidad * factor * 1000) / 1000),
      unidad: i.unidad,
    }));
}
