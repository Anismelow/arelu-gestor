import type { EstadoPedido, Rol, TipoMedida, UnidadMedida, UnidadVenta } from "./tipos";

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

/** "2026-12-12" → "sábado, 12 de diciembre". */
export function formatearFechaLarga(fecha: string): string {
  return new Date(`${fecha}T00:00:00`).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
}

/** Cuántos días faltan hasta una fecha (negativo si ya pasó). */
export function diasHasta(fecha: string): number {
  const unDia = 24 * 60 * 60 * 1000;
  // Math.round: los días de cambio de hora duran 23 o 25 horas
  return Math.round((new Date(`${fecha}T00:00:00`).getTime() - new Date(`${hoyIso()}T00:00:00`).getTime()) / unDia);
}

/** "Hoy", "Mañana", "En 8 días", "Hace 3 días": lo que importa de una entrega es cuánto falta. */
export function cuandoEs(fecha: string): string {
  const dias = diasHasta(fecha);
  if (dias === 0) return "Hoy";
  if (dias === 1) return "Mañana";
  if (dias === -1) return "Ayer";
  return dias > 0 ? `En ${dias} días` : `Hace ${-dias} días`;
}

/** Fecha de hoy en formato "2026-12-04", en la hora local (para <input type="date">). */
export function hoyIso(): string {
  return aIso(new Date());
}

/** Una fecha (hora local) en formato "2026-12-04". No se usa toISOString(): ese pasa a UTC y puede cambiar el día. */
export function aIso(fecha: Date): string {
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

/** Primer y último día del mes de una fecha, desplazado 'meses' (0 = este mes, -1 = el pasado). */
export function rangoDelMes(meses = 0): { desde: string; hasta: string } {
  const hoy = new Date();
  // El día 0 del mes siguiente es el último día de este (28, 29, 30 o 31: lo resuelve Date)
  return {
    desde: aIso(new Date(hoy.getFullYear(), hoy.getMonth() + meses, 1)),
    hasta: aIso(new Date(hoy.getFullYear(), hoy.getMonth() + meses + 1, 0)),
  };
}

/** 12 → "diciembre". */
export function nombreDelMes(mes: number): string {
  return new Date(2000, mes - 1, 1).toLocaleDateString("es-ES", { month: "long" });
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

/** 12.5 → "12,50": para rellenar un campo de dinero con lo que vino del backend. */
export function dineroATexto(valor: number): string {
  return valor.toFixed(2).replace(".", ",");
}

/** 2.5 → "2,5": para rellenar un campo de número. */
export function numeroATexto(valor: number): string {
  return String(valor).replace(".", ",");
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

export const NOMBRE_ESTADO_PEDIDO: Record<EstadoPedido, string> = {
  PENDIENTE: "Pendiente",
  ENTREGADO: "Entregado",
  CANCELADO: "Cancelado",
};

/** "Tarta para 20 personas", "Galletas New York, 12 unidades". */
export function describirCantidad(nombre: string, cantidad: number, unidadVenta: UnidadVenta): string {
  const { plural, singular } = CANTIDAD_DE_VENTA[unidadVenta];
  const palabra = cantidad === 1 ? singular : plural;
  return unidadVenta === "PERSONAS" ? `${nombre} para ${cantidad} ${palabra}` : `${nombre}, ${cantidad} ${palabra}`;
}
