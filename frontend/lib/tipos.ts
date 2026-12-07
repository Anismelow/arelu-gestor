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

/* ---------- Calculadora (lo que devuelve POST /api/presupuestos/calcular) ---------- */

export type LineaIngredientePresupuesto = {
  ingredienteId: number;
  nombre: string;
  cantidad: number;
  unidad: UnidadMedida;
  precioPorUnidadBase: number;
  importe: number;
};

export type ProductoPresupuesto = {
  productoId: number;
  nombre: string;
  unidadVenta: UnidadVenta;
  cantidad: number | null;
  ingredientes: LineaIngredientePresupuesto[];
  subtotal: number;
  costePorUnidad: number | null;
};

export type Presupuesto = {
  productos: ProductoPresupuesto[];
  totalIngredientes: number;
  totalConceptos: number;
  materiales: number;
  horas: number;
  precioHora: number;
  manoDeObra: number;
  costeTotal: number;
  margenPorcentaje: number;
  beneficio: number;
  precioSugerido: number;
};

/* ---------- Recetas ---------- */

export type RecetaIngrediente = {
  ingredienteId: number;
  nombre: string;
  tipoMedida: TipoMedida;
  activo: boolean; // si se retiró después de guardar la receta
  cantidad: number;
  unidad: UnidadMedida;
};

export type Receta = {
  id: number;
  nombre: string;
  productoId: number;
  productoNombre: string;
  unidadVenta: UnidadVenta;
  rendimiento: number; // para cuántas personas o unidades sale
  ingredientes: RecetaIngrediente[];
};

/* ---------- Pedidos ---------- */

export type EstadoPedido = "PENDIENTE" | "ENTREGADO" | "CANCELADO";

export type PedidoProducto = {
  productoId: number;
  nombre: string;
  unidadVenta: UnidadVenta;
  cantidad: number;
  saborBizcocho: string | null;
  relleno: string | null;
  decoracion: string | null;
  costeIngredientes: number;
};

export type Pedido = {
  id: number;
  clienteNombre: string;
  clienteTelefono: string | null;
  fechaEntrega: string; // "2026-12-12"
  lugarEntrega: string | null;
  notas: string | null;
  estado: EstadoPedido;
  productos: PedidoProducto[];
  // La foto de la calculadora el día que se creó
  totalIngredientes: number;
  totalConceptos: number;
  horas: number;
  precioHora: number;
  manoDeObra: number;
  costeTotal: number;
  margenPorcentaje: number;
  precioSugerido: number;
  // Lo acordado
  precioFinal: number;
  anticipo: number | null;
  pendienteDeCobro: number;
  beneficio: number;
  creadoEn: string;
};

/* ---------- Ventas ---------- */

export type VentasDelMes = { anio: number; mes: number; pedidos: number; vendido: number; beneficio: number };

export type VentasDelProducto = { nombre: string; unidadVenta: UnidadVenta; pedidos: number; cantidad: number };

export type ResumenVentas = {
  desde: string;
  hasta: string;
  pedidosEntregados: number;
  pedidosCancelados: number;
  vendido: number;
  coste: number;
  beneficio: number;
  ticketMedio: number;
  porMes: VentasDelMes[];
  porProducto: VentasDelProducto[];
};
