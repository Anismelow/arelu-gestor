"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";

import { AvisoError, Campo, Opciones, PieFormulario } from "@/components/formulario";
import { Cabecera, Cargando, ErrorCarga, Vacio } from "@/components/pantalla";
import { Precio } from "@/components/precio";
import { api } from "@/lib/api";
import { formatearCantidad, formatearEuros, hoyIso, leerNumero, NOMBRE_UNIDAD, precioLegible, TIPO_DE_UNIDAD, UNIDADES_POR_TIPO } from "@/lib/formato";
import { useDatos, useEnvio } from "@/lib/hooks";
import type { Compra, Ingrediente, Tienda, UnidadMedida } from "@/lib/tipos";

export default function PaginaNuevaCompra() {
  const parametros = useSearchParams();
  const ingredientes = useDatos<Ingrediente[]>("/api/ingredientes");
  // Los retirados no se ofrecen (y el backend tampoco los aceptaría)
  const disponibles = ingredientes.datos?.filter((i) => i.activo) ?? [];
  const tiendas = useDatos<Tienda[]>("/api/tiendas");

  // Si se llega desde un ingrediente (?ingrediente=3), ya viene elegido
  const [ingredienteId, setIngredienteId] = useState(parametros.get("ingrediente") ?? "");
  const [tiendaId, setTiendaId] = useState("");
  const [hoy] = useState(hoyIso);
  const [fecha, setFecha] = useState(hoy);
  const [cantidad, setCantidad] = useState("");
  const [unidad, setUnidad] = useState<UnidadMedida | null>(null);
  const [precioTotal, setPrecioTotal] = useState("");
  const [guardada, setGuardada] = useState<Compra | null>(null);
  const { enviando, error, errores, enviar } = useEnvio();

  const ingrediente = disponibles.find((i) => String(i.id) === ingredienteId);
  const unidadesPosibles = ingrediente ? UNIDADES_POR_TIPO[ingrediente.tipoMedida] : [];
  // Si se cambia de ingrediente (de harina a leche), la unidad elegida deja de valer: se usa la primera posible
  const unidadElegida = unidad && unidadesPosibles.includes(unidad) ? unidad : (unidadesPosibles[0] ?? null);

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    enviar(async () => {
      const compra = await api<Compra>("/api/compras", "POST", {
        ingredienteId: ingredienteId ? Number(ingredienteId) : null,
        tiendaId: tiendaId ? Number(tiendaId) : null,
        fecha,
        cantidad: leerNumero(cantidad),
        unidad: unidadElegida,
        precioTotal: leerNumero(precioTotal),
      });
      setGuardada(compra);
    });
  }

  /** Otra compra del mismo viaje al súper: se mantienen la tienda y la fecha. */
  function registrarOtra() {
    setGuardada(null);
    setIngredienteId("");
    setCantidad("");
    setPrecioTotal("");
  }

  if (ingredientes.cargando) {
    return <Cargando />;
  }
  if (ingredientes.error) {
    return <ErrorCarga mensaje={ingredientes.error} alReintentar={ingredientes.recargar} />;
  }

  // ---------- Compra guardada: el precio que de verdad sale ----------
  if (guardada) {
    const { valor, unidad: porUnidad } = precioLegible(guardada.precioPorUnidadBase, TIPO_DE_UNIDAD[guardada.unidad]);
    return (
      <>
        <Cabecera titulo="Compra guardada" />
        <div className="grupo mb-4 p-5">
          <p className="text-niebla">
            {formatearCantidad(guardada.cantidad)} {NOMBRE_UNIDAD[guardada.unidad]} de{" "}
            <strong className="font-semibold text-mora">{guardada.ingrediente}</strong>
            {guardada.tienda && ` en ${guardada.tienda}`}, por {formatearEuros(guardada.precioTotal)}.
          </p>
          <p className="mt-5 font-semibold">Te sale a</p>
          <Precio valor={valor} unidad={porUnidad} tamano="lg" />
        </div>
        <PieFormulario>
          <Link href={`/ingredientes/${guardada.ingredienteId}`} className="boton boton-secundario">
            Ver compras de {guardada.ingrediente}
          </Link>
          <button type="button" className="boton" onClick={registrarOtra}>
            Registrar otra compra
          </button>
        </PieFormulario>
      </>
    );
  }

  // ---------- Formulario ----------
  return (
    <>
      <Cabecera titulo="Registrar compra" descripcion="Apunta lo que has comprado y lo que te ha costado." />

      {disponibles.length === 0 ? (
        <Vacio
          texto="Para apuntar una compra, primero añade el ingrediente."
          accion={
            <Link href="/ingredientes" className="boton">
              Ir a ingredientes
            </Link>
          }
        />
      ) : (
        <form onSubmit={guardar} className="space-y-6" noValidate>
          <Campo etiqueta="Ingrediente" error={errores.ingredienteId}>
            <select
              className="entrada"
              value={ingredienteId}
              onChange={(e) => setIngredienteId(e.target.value)}
              aria-invalid={Boolean(errores.ingredienteId)}
            >
              <option value="">Elige un ingrediente</option>
              {disponibles.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.nombre}
                </option>
              ))}
            </select>
          </Campo>

          <div className="grid gap-6 sm:grid-cols-2">
            <Campo etiqueta="Cantidad" error={errores.cantidad}>
              <input
                className="entrada"
                inputMode="decimal"
                autoComplete="off"
                placeholder="Por ejemplo, 5"
                value={cantidad}
                onChange={(e) => setCantidad(e.target.value)}
                aria-invalid={Boolean(errores.cantidad)}
              />
            </Campo>
            {ingrediente ? (
              <Opciones
                etiqueta="Unidad"
                opciones={unidadesPosibles.map((u) => ({ valor: u, texto: NOMBRE_UNIDAD[u] }))}
                valor={unidadElegida}
                alCambiar={setUnidad}
                error={errores.unidad}
              />
            ) : (
              <div>
                <p className="mb-1.5 font-semibold">Unidad</p>
                <p className="flex min-h-12 items-center text-niebla">Elige antes el ingrediente</p>
              </div>
            )}
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <Campo etiqueta="Precio total (€)" error={errores.precioTotal} ayuda="Lo que pagaste por todo">
              <input
                className="entrada"
                inputMode="decimal"
                autoComplete="off"
                placeholder="Por ejemplo, 4,80"
                value={precioTotal}
                onChange={(e) => setPrecioTotal(e.target.value)}
                aria-invalid={Boolean(errores.precioTotal)}
              />
            </Campo>
            <Campo etiqueta="Fecha" error={errores.fecha}>
              <input
                type="date"
                className="entrada"
                value={fecha}
                max={hoy}
                onChange={(e) => setFecha(e.target.value)}
                aria-invalid={Boolean(errores.fecha)}
              />
            </Campo>
          </div>

          <Campo
            etiqueta="Tienda (opcional)"
            error={errores.tiendaId}
            ayuda={tiendas.datos?.length === 0 ? "Puedes añadir tus tiendas en Ajustes." : undefined}
          >
            <select className="entrada" value={tiendaId} onChange={(e) => setTiendaId(e.target.value)}>
              <option value="">Sin tienda</option>
              {tiendas.datos?.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nombre}
                </option>
              ))}
            </select>
          </Campo>

          <AvisoError mensaje={error} />

          <PieFormulario>
            <button type="submit" className="boton boton-acento w-full sm:w-auto" disabled={enviando}>
              {enviando ? "Guardando…" : "Guardar compra"}
            </button>
          </PieFormulario>
        </form>
      )}
    </>
  );
}
