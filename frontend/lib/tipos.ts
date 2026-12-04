/**
 * Los mismos datos que los DTOs de Java.
 * Si el backend cambia un campo, TypeScript avisa aquí al compilar.
 * (Los BigDecimal de Java llegan en el JSON como números.)
 */

export type Rol = "ADMIN" | "SUB_ADMIN";
export type UnidadVenta = "PERSONAS" | "UNIDADES";
export type TipoMedida = "PESO" | "VOLUMEN" | "UNIDAD";
export type UnidadMedida = "KILOGRAMO" | "GRAMO" | "LITRO" | "MILILITRO" | "UNIDAD";

export type Producto = {
  id: number;
  nombre: string;
  unidadVenta: UnidadVenta;
  activo: boolean;
};

export type Ingrediente = {
  id: number;
  nombre: string;
  tipoMedida: TipoMedida;
  activo: boolean; // false = retirado: ya no se usa, pero se conserva su historial de compras
};

export type Tienda = {
  id: number;
  nombre: string;
};

export type Compra = {
  id: number;
  ingredienteId: number;
  ingrediente: string;
  tiendaId: number | null;
  tienda: string | null;
  fecha: string; // "2026-12-04"
  cantidad: number;
  unidad: UnidadMedida;
  precioTotal: number;
  precioPorUnidadBase: number; // € por g, ml o ud
};

export type Configuracion = {
  precioHora: number;
  margenPorcentaje: number;
};

export type ConceptoPorDefecto = {
  id: number;
  nombre: string;
  importe: number;
};

export type Usuario = {
  id: number;
  nombreDeUsuario: string;
  email: string;
  rol: Rol;
  activo: boolean;
  creadoEn: string;
};

export type TokenResponse = {
  token: string;
  tipo: string;
  expiraEnSegundos: number;
};
