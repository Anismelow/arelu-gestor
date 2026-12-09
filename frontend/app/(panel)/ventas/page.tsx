"use client";

import { useState } from "react";

import { Campo } from "@/components/formulario";
import { Cabecera, Cargando, ErrorCarga, Seccion, Vacio } from "@/components/pantalla";
import { Precio } from "@/components/precio";
import { aIso, CANTIDAD_DE_VENTA, formatearEuros, formatearFechaLarga, nombreDelMes, rangoDelMes } from "@/lib/formato";
import { useDatos } from "@/lib/hooks";
import type { ResumenVentas } from "@/lib/tipos";

type Periodo = "este-mes" | "mes-pasado" | "este-anio" | "elegir";

const PERIODOS: { periodo: Periodo; texto: string }[] = [
  { periodo: "este-mes", texto: "Este mes" },
  { periodo: "mes-pasado", texto: "Mes pasado" },
  { periodo: "este-anio", texto: "Este año" },
  { periodo: "elegir", texto: "Elegir fechas" },
];

function rangoDe(periodo: Periodo): { desde: string; hasta: string } {
  if (periodo === "mes-pasado") return rangoDelMes(-1);
  if (periodo === "este-anio") {
    const anio = new Date().getFullYear();
    return { desde: aIso(new Date(anio, 0, 1)), hasta: aIso(new Date(anio, 11, 31)) };
  }
  return rangoDelMes(0);
}

/** Lo vendido entre dos fechas. Los números los calcula el backend; aquí solo se eligen las fechas y se pintan. */
export default function PaginaVentas() {
  const [periodo, setPeriodo] = useState<Periodo>("este-mes");
  const [fechas, setFechas] = useState(() => rangoDelMes(0)); // solo para "Elegir fechas"

  const { desde, hasta } = periodo === "elegir" ? fechas : rangoDe(periodo);
  const fechasValidas = desde !== "" && hasta !== "" && desde <= hasta; // "2026-12-01" se compara bien como texto

  return (
    <>
      <Cabecera
        titulo="Ventas"
        descripcion="Los pedidos entregados, contados por su fecha de entrega."
        volverA={{ href: "/", texto: "Pedidos" }}
      />

      <fieldset className="mb-5">
        <legend className="sr-only">Periodo</legend>
        {/* En el móvil, 2 × 2; desde tablet, las 4 en fila */}
        <div className="segmentado grid-flow-row grid-cols-2 sm:grid-flow-col sm:grid-cols-none">
          {PERIODOS.map((p) => (
            <label key={p.periodo} className="segmentado-opcion">
              <input
                type="radio"
                name="periodo"
                value={p.periodo}
                checked={periodo === p.periodo}
                onChange={() => setPeriodo(p.periodo)}
                className="sr-only"
              />
              <span>{p.texto}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {periodo === "elegir" && (
        <div className="grupo mb-5 grid grid-cols-2 gap-4 p-4">
          <Campo etiqueta="Desde">
            <input
              className="entrada"
              type="date"
              value={fechas.desde}
              onChange={(e) => setFechas((f) => ({ ...f, desde: e.target.value }))}
            />
          </Campo>
          <Campo etiqueta="Hasta" error={fechasValidas ? undefined : "Tiene que ser igual o posterior a «Desde»"}>
            <input
              className="entrada"
              type="date"
              value={fechas.hasta}
              onChange={(e) => setFechas((f) => ({ ...f, hasta: e.target.value }))}
            />
          </Campo>
        </div>
      )}

      {/* key: al cambiar de fechas se monta de nuevo, sin enseñar un momento los números del periodo anterior */}
      {fechasValidas && <Resumen key={`${desde}_${hasta}`} desde={desde} hasta={hasta} />}
    </>
  );
}

function Resumen({ desde, hasta }: { desde: string; hasta: string }) {
  const resumen = useDatos<ResumenVentas>(`/api/ventas/resumen?desde=${desde}&hasta=${hasta}`);

  if (resumen.cargando) return <Cargando />;
  if (resumen.error || !resumen.datos) {
    return <ErrorCarga mensaje={resumen.error ?? "No se ha podido cargar el resumen."} alReintentar={resumen.recargar} />;
  }

  const r = resumen.datos;
  const rango = `del ${formatearFechaLarga(desde).replace(/^\S+, /, "")} al ${formatearFechaLarga(hasta).replace(/^\S+, /, "")}`;

  if (r.pedidosEntregados === 0) {
    return (
      <Vacio
        texto={`No hay pedidos entregados ${rango}.${
          r.pedidosCancelados > 0 ? ` Se cancelaron ${r.pedidosCancelados}.` : ""
        }`}
      />
    );
  }

  return (
    <>
      {/* Lo más importante, grande: cuánto ha entrado */}
      <section className="grupo p-5" aria-label="Lo vendido">
        <p className="font-semibold">Vendido {rango}</p>
        <Precio valor={r.vendido} tamano="lg" className="mt-1 block" />
        <p className="mt-1 text-niebla">
          En {r.pedidosEntregados} {r.pedidosEntregados === 1 ? "pedido entregado" : "pedidos entregados"}
          {r.pedidosCancelados > 0 &&
            `, y ${r.pedidosCancelados} ${r.pedidosCancelados === 1 ? "cancelado" : "cancelados"}`}
          .
        </p>
      </section>

      <dl className="mt-4 grid grid-cols-2 gap-3">
        <Dato texto="Beneficio" valor={r.beneficio} />
        <Dato texto="Coste" valor={r.coste} />
        <Dato texto="Media por pedido" valor={r.ticketMedio} />
        <div className="grupo p-4">
          <dt className="text-[0.95rem] text-niebla">Cancelados</dt>
          <dd className="titulo mt-1 text-3xl">{r.pedidosCancelados}</dd>
        </div>
      </dl>
      <p className="mt-2 mb-10 text-[0.95rem] text-niebla">
        El coste incluye tus horas de trabajo: el beneficio es lo que queda después de pagarte tu tiempo.
      </p>

      {r.porMes.length > 1 && (
        <Seccion titulo="Mes a mes">
          <ul className="grupo">
            {r.porMes.map((m) => (
              <li key={`${m.anio}-${m.mes}`} className="fila">
                <span>
                  <span className="block font-semibold first-letter:uppercase">
                    {nombreDelMes(m.mes)} de {m.anio}
                  </span>
                  <span className="block text-[0.95rem] text-niebla">
                    {m.pedidos} {m.pedidos === 1 ? "pedido" : "pedidos"}, beneficio {formatearEuros(m.beneficio)}
                  </span>
                </span>
                <span className="font-semibold tabular-nums">{formatearEuros(m.vendido)}</span>
              </li>
            ))}
          </ul>
        </Seccion>
      )}

      <Seccion titulo="Lo que más se vende">
        <ul className="grupo">
          {r.porProducto.map((p) => {
            const palabras = CANTIDAD_DE_VENTA[p.unidadVenta];
            return (
              <li key={p.nombre} className="fila">
                <span>
                  <span className="block font-semibold">{p.nombre}</span>
                  <span className="block text-[0.95rem] text-niebla">
                    {p.cantidad} {p.cantidad === 1 ? palabras.singular : palabras.plural} en total
                  </span>
                </span>
                <span className="shrink-0 text-niebla tabular-nums">
                  {p.pedidos} {p.pedidos === 1 ? "pedido" : "pedidos"}
                </span>
              </li>
            );
          })}
        </ul>
      </Seccion>
    </>
  );
}

function Dato({ texto, valor }: { texto: string; valor: number }) {
  return (
    <div className="grupo p-4">
      <dt className="text-[0.95rem] text-niebla">{texto}</dt>
      <dd className={`mt-1 ${valor < 0 ? "text-frambuesa-oscura" : ""}`}>
        <Precio valor={valor} tamano="sm" />
      </dd>
    </div>
  );
}
