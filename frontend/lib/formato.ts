import type { Rol, TipoMedida, UnidadMedida, UnidadVenta } from "./tipos";

/**
 * Cómo se ENSEÑAN los datos (textos y números en español).
 * Aquí no se calcula nada del negocio: eso lo hace siempre el backend.
 */

const euros = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });
const cantidades = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 3 });

export function formatearEuros(valor: number): string {
  return euros.format(valor);
}

export function formatearCantidad(valor: number): string {
  return cantidades.format(valor);
}

/** Separa 1234.5 en { enteros: "1234", centimos: "50" } para pintarlo como una etiqueta de precio. */
export function partirPrecio(valor: number): { enteros: string; centimos: string } {
  const [enteros, centimos] = valor.toFixed(2).split(".");
  return { enteros: Number(enteros).toLocaleString("es-ES"), centimos };
}

/** "2026-12-04" → "4 dic 2026" (sin desfases de zona horaria). */
export function formatearFecha(fecha: string): string {
  return new Date(`${fecha}T00:00:00`).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Fecha de hoy en formato "2026-12-04", en la hora local (para <input type="date">). */
export function hoyIso(): string {
  const ahora = new Date();
  const mes = String(ahora.getMonth() + 1).padStart(2, "0");
  const dia = String(ahora.getDate()).padStart(2, "0");
  return `${ahora.getFullYear()}-${mes}-${dia}`;
}

/** Convierte lo que se teclea ("4,80") en número (4.8). Vacío o inválido → null (el backend dirá que falta). */
export function leerNumero(texto: string): number | null {
  const limpio = texto.trim().replace(",", ".");
  if (limpio === "") {
    return null;
  }
  const numero = Number(limpio);
  return Number.isFinite(numero) ? numero : null;
}

/**
 * El backend guarda el precio por g / ml / ud (0,00096 €/g).
 * Para leerlo de un vistazo se enseña por kg / L / ud (0,96 €/kg).
 */
export function precioLegible(precioPorUnidadBase: number, tipo: TipoMedida): { valor: number; unidad: string } {
  if (tipo === "PESO") {
    return { valor: precioPorUnidadBase * 1000, unidad: "kg" };
  }
  if (tipo === "VOLUMEN") {
    return { valor: precioPorUnidadBase * 1000, unidad: "L" };
  }
  return { valor: precioPorUnidadBase, unidad: "ud." };
}

export const TIPO_DE_UNIDAD: Record<UnidadMedida, TipoMedida> = {
  KILOGRAMO: "PESO",
  GRAMO: "PESO",
  LITRO: "VOLUMEN",
  MILILITRO: "VOLUMEN",
  UNIDAD: "UNIDAD",
};

/** Qué unidades tienen sentido para cada tipo de ingrediente (solo para no ofrecer "litros de harina"). */
export const UNIDADES_POR_TIPO: Record<TipoMedida, UnidadMedida[]> = {
  PESO: ["KILOGRAMO", "GRAMO"],
  VOLUMEN: ["LITRO", "MILILITRO"],
  UNIDAD: ["UNIDAD"],
};

/** Al gastar se piensa en gramos y mililitros, no en kilos: es la unidad que sale por defecto. */
export const UNIDAD_DE_CONSUMO: Record<TipoMedida, UnidadMedida> = {
  PESO: "GRAMO",
  VOLUMEN: "MILILITRO",
  UNIDAD: "UNIDAD",
};

/** "20 personas", "12 unidades"; y en singular para "0,36 € por persona". */
export const CANTIDAD_DE_VENTA: Record<UnidadVenta, { plural: string; singular: string }> = {
  PERSONAS: { plural: "personas", singular: "persona" },
  UNIDADES: { plural: "unidades", singular: "unidad" },
};

export const NOMBRE_UNIDAD: Record<UnidadMedida, string> = {
  KILOGRAMO: "kg",
  GRAMO: "g",
  LITRO: "L",
  MILILITRO: "ml",
  UNIDAD: "ud.",
};

export const NOMBRE_TIPO_MEDIDA: Record<TipoMedida, string> = {
  PESO: "Por peso",
  VOLUMEN: "Por volumen",
  UNIDAD: "Por unidades",
};

export const NOMBRE_UNIDAD_VENTA: Record<UnidadVenta, string> = {
  PERSONAS: "Por personas",
  UNIDADES: "Por unidades",
};

export const NOMBRE_ROL: Record<Rol, string> = {
  ADMIN: "Administración",
  SUB_ADMIN: "Gestión del obrador",
};
