import { NOMBRE_ESTADO_PEDIDO } from "@/lib/formato";
import type { EstadoPedido } from "@/lib/tipos";

const COLORES: Record<EstadoPedido, string> = {
  PENDIENTE: "bg-frambuesa-suave text-frambuesa-oscura",
  ENTREGADO: "bg-pistacho-suave text-pistacho",
  CANCELADO: "bg-azucar text-niebla ring-1 ring-linea ring-inset",
};

/** "Pendiente", "Entregado" o "Cancelado", con su color (y siempre con el texto: el color solo no basta). */
export function EtiquetaEstado({ estado }: { estado: EstadoPedido }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-[0.9rem] font-semibold ${COLORES[estado]}`}>
      {NOMBRE_ESTADO_PEDIDO[estado]}
    </span>
  );
}
