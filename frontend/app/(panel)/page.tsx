"use client";

import Link from "next/link";
import { useState } from "react";

import { IconoFlecha } from "@/components/iconos";
import { Cargando, ErrorCarga, Vacio } from "@/components/pantalla";
import { Precio } from "@/components/precio";
import { useSesion } from "@/components/sesion";
import { cuandoEs, describirCantidad, diasHasta, rangoDelMes } from "@/lib/formato";
import { useDatos } from "@/lib/hooks";
import type { EstadoPedido, Pedido, ResumenVentas } from "@/lib/tipos";

const PESTANAS: { estado: EstadoPedido; texto: string }[] = [
  { estado: "PENDIENTE", texto: "Pendientes" },
  { estado: "ENTREGADO", texto: "Entregados" },
  { estado: "CANCELADO", texto: "Cancelados" },
];

/** La portada: los pedidos. Lo primero que hay que saber al abrir la app es qué hay que entregar. */
export default function PaginaPedidos() {
  const { usuario } = useSesion();
  const [hoy] = useState(() =>
    new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" }),
  );
  const [estado, setEstado] = useState<EstadoPedido>("PENDIENTE");

  return (
    <>
      <header className="mb-7">
        <p className="text-niebla">
          Hola, {usuario}. Hoy es {hoy}.
        </p>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-4">
          <h1 className="titulo text-[2.75rem] md:text-6xl">Pedidos</h1>
          <Link href="/calculadora" className="boton">
            Nuevo pedido
          </Link>
        </div>
      </header>

      <VendidoEsteMes />

      <fieldset className="mb-5">
        <legend className="sr-only">Qué pedidos ver</legend>
        <div className="segmentado">
          {PESTANAS.map((pestana) => (
            <label key={pestana.estado} className="segmentado-opcion">
              <input
                type="radio"
                name="estado"
                value={pestana.estado}
                checked={estado === pestana.estado}
                onChange={() => setEstado(pestana.estado)}
                className="sr-only"
              />
              <span>{pestana.texto}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* key: al cambiar de pestaña se monta una lista nueva, sin enseñar un momento la anterior */}
      <ListaPedidos key={estado} estado={estado} />
    </>
  );
}

/** La puerta a Ventas en el móvil: lo vendido este mes, de un vistazo. Si falla, no se enseña (no es lo principal). */
function VendidoEsteMes() {
  const [{ desde, hasta }] = useState(() => rangoDelMes(0));
  const resumen = useDatos<ResumenVentas>(`/api/ventas/resumen?desde=${desde}&hasta=${hasta}`);
  const r = resumen.datos;
  if (!r) return null;

  const mes = new Date().toLocaleDateString("es-ES", { month: "long" });
  return (
    <Link href="/ventas" className="grupo fila mb-6">
      <span>
        <span className="block font-semibold">Vendido en {mes}</span>
        <span className="block text-[0.95rem] text-niebla">
          {r.pedidosEntregados === 0
            ? "Aún ningún pedido entregado"
            : `${r.pedidosEntregados} ${r.pedidosEntregados === 1 ? "pedido entregado" : "pedidos entregados"}`}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        <Precio valor={r.vendido} tamano="sm" />
        <IconoFlecha className="size-5 text-niebla" />
      </span>
    </Link>
  );
}

function ListaPedidos({ estado }: { estado: EstadoPedido }) {
  const pedidos = useDatos<Pedido[]>(`/api/pedidos?estado=${estado}`);

  if (pedidos.cargando) return <Cargando />;
  if (pedidos.error || !pedidos.datos) {
    return <ErrorCarga mensaje={pedidos.error ?? "No se han podido cargar los pedidos."} alReintentar={pedidos.recargar} />;
  }
  if (pedidos.datos.length === 0) {
    return estado === "PENDIENTE" ? (
      <Vacio
        texto="No tienes pedidos pendientes. Calcula un precio y, si el cliente dice que sí, créalo desde ahí."
        accion={
          <Link href="/calculadora" className="boton">
            Calcular un precio
          </Link>
        }
      />
    ) : (
      <Vacio texto={estado === "ENTREGADO" ? "Todavía no has entregado ningún pedido." : "No hay pedidos cancelados."} />
    );
  }

  return (
    <ul className="grupo">
      {pedidos.datos.map((pedido) => {
        const fecha = new Date(`${pedido.fechaEntrega}T00:00:00`);
        const dias = diasHasta(pedido.fechaEntrega);
        return (
          <li key={pedido.id}>
            <Link href={`/pedidos/${pedido.id}`} className="fila">
              <span className="flex min-w-0 items-center gap-4">
                {/* La fecha, grande: es lo que se busca con la vista */}
                <span className="w-12 shrink-0 text-center leading-none">
                  <span className="titulo block text-[2rem]">{fecha.getDate()}</span>
                  <span className="mt-1 block text-[0.85rem] text-niebla">
                    {fecha.toLocaleDateString("es-ES", { month: "short" })}
                  </span>
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{pedido.clienteNombre}</span>
                  <span className="block truncate text-[0.95rem] text-niebla">
                    {pedido.productos.map((p) => describirCantidad(p.nombre, p.cantidad, p.unidadVenta)).join(", ")}
                  </span>
                  {estado === "PENDIENTE" && (
                    <span
                      className={`mt-1 inline-block rounded-full px-2 text-[0.85rem] font-semibold ${
                        dias <= 1 ? "bg-frambuesa-suave text-frambuesa-oscura" : "bg-azucar text-niebla"
                      }`}
                    >
                      {cuandoEs(pedido.fechaEntrega)}
                    </span>
                  )}
                </span>
              </span>
              <Precio valor={pedido.precioFinal} tamano="sm" className="shrink-0" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
