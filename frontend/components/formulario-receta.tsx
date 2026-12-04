"use client";

import { useMemo, useState, type FormEvent } from "react";

import { AvisoError, Campo, PieFormulario } from "./formulario";
import { LineasIngredientes } from "./lineas-ingredientes";
import { api } from "@/lib/api";
import { useCalculoEnVivo, type PeticionPresupuesto } from "@/lib/calculo";
import { CANTIDAD_DE_VENTA, formatearEuros, leerNumero } from "@/lib/formato";
import { useEnvio } from "@/lib/hooks";
import { lineasDeReceta, lineasParaEnviar, lineaVacia, type LineaIngrediente } from "@/lib/lineas";
import type { Ingrediente, Producto, Receta } from "@/lib/tipos";

/** Crear (sin receta) o cambiar (con receta). Mientras se escribe, enseña lo que cuesta HOY. */
export function FormularioReceta({
  receta,
  productos,
  ingredientes,
  alTerminar,
}: {
  receta?: Receta;
  productos: Producto[];
  ingredientes: Ingrediente[];
  alTerminar: (receta: Receta) => void;
}) {
  const [nombre, setNombre] = useState(receta?.nombre ?? "");
  const [productoId, setProductoId] = useState(receta ? String(receta.productoId) : "");
  const [rendimiento, setRendimiento] = useState(receta ? String(receta.rendimiento) : "");
  const [lineas, setLineas] = useState<LineaIngrediente[]>(() => (receta ? lineasDeReceta(receta, 1) : [lineaVacia()]));
  const { enviando, error, errores, enviar } = useEnvio();

  const tipoDe = useMemo(() => new Map(ingredientes.map((i) => [String(i.id), i.tipoMedida])), [ingredientes]);
  const producto = productos.find((p) => String(p.id) === productoId);
  const palabras = producto ? CANTIDAD_DE_VENTA[producto.unidadVenta] : null;
  const retirados = receta?.ingredientes.filter((i) => !i.activo) ?? [];
  const sinCantidad = lineas.filter((l) => l.ingredienteId !== "" && !((leerNumero(l.cantidad) ?? 0) > 0)).length;

  // Lo que cuesta hoy: la misma calculadora, con un solo producto, sin gastos ni horas
  const { peticion, claves } = useMemo(() => {
    const { claves, ingredientes: paraEnviar } = lineasParaEnviar(lineas, tipoDe);
    if (!productoId || paraEnviar.length === 0) return { peticion: null, claves };
    const cantidad = leerNumero(rendimiento);
    const cuerpo: PeticionPresupuesto = {
      productos: [
        {
          productoId: Number(productoId),
          cantidad: cantidad !== null && Number.isInteger(cantidad) && cantidad > 0 ? cantidad : null,
          ingredientes: paraEnviar,
        },
      ],
      conceptos: [],
      horas: 0,
      precioHora: null,
      margenPorcentaje: null,
    };
    return { peticion: JSON.stringify(cuerpo), claves };
  }, [productoId, rendimiento, lineas, tipoDe]);
  const calculo = useCalculoEnVivo(peticion, claves);
  const calculado = calculo.resultado?.datos.productos[0];
  const importes = new Map<number, number>();
  calculo.resultado?.contexto.forEach((clave, i) => {
    const linea = calculado?.ingredientes[i];
    if (linea) importes.set(clave, linea.importe);
  });

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const cuerpo = {
      nombre,
      productoId: productoId ? Number(productoId) : null,
      rendimiento: leerNumero(rendimiento),
      ingredientes: lineasParaEnviar(lineas, tipoDe).ingredientes,
    };
    enviar(async () => {
      const guardada = receta
        ? await api<Receta>(`/api/recetas/${receta.id}`, "PUT", cuerpo)
        : await api<Receta>("/api/recetas", "POST", cuerpo);
      alTerminar(guardada);
    });
  }

  return (
    <form onSubmit={guardar} className="space-y-6" noValidate>
      <div className="grupo space-y-5 p-5">
        <Campo etiqueta="Nombre" error={errores.nombre}>
          <input
            className="entrada"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Por ejemplo, bizcocho de chocolate"
            aria-invalid={Boolean(errores.nombre)}
          />
        </Campo>
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo etiqueta="Producto" error={errores.productoId}>
            <select
              className="entrada"
              value={productoId}
              onChange={(e) => setProductoId(e.target.value)}
              aria-invalid={Boolean(errores.productoId)}
            >
              <option value="">Elige un producto</option>
              {productos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                </option>
              ))}
              {/* Si el producto de la receta se retiró, sigue saliendo para que se vea cuál era */}
              {receta && !productos.some((p) => p.id === receta.productoId) && (
                <option value={receta.productoId}>{receta.productoNombre} (retirado)</option>
              )}
            </select>
          </Campo>
          <Campo
            etiqueta={palabras ? `¿Para cuántas ${palabras.plural} sale?` : "¿Para cuántas personas o unidades sale?"}
            error={errores.rendimiento}
          >
            <input
              className="entrada"
              inputMode="numeric"
              placeholder="Ej. 10"
              value={rendimiento}
              onChange={(e) => setRendimiento(e.target.value)}
              aria-invalid={Boolean(errores.rendimiento)}
            />
          </Campo>
        </div>
      </div>

      <section aria-label="Ingredientes de la receta">
        <h2 className="subtitulo-seccion">Lo que lleva</h2>
        {retirados.length > 0 && (
          <p className="aviso-error mb-3">
            {retirados.map((i) => i.nombre).join(", ")} {retirados.length === 1 ? "está retirado" : "están retirados"}: al
            guardar se quitará de la receta.
          </p>
        )}
        <div className="grupo">
          <LineasIngredientes lineas={lineas} ingredientes={ingredientes} importes={importes} alCambiar={setLineas} />
          <div className={`flex items-start justify-between gap-4 border-t border-linea bg-azucar px-4 py-3 ${calculo.calculando ? "opacity-60" : ""}`}>
            <span className="font-semibold">Coste de los ingredientes hoy</span>
            <span className="shrink-0 whitespace-nowrap text-right">
              <strong className="block font-semibold tabular-nums">{calculado ? formatearEuros(calculado.subtotal) : "—"}</strong>
              {calculado?.costePorUnidad != null && palabras && (
                <span className="block text-[0.95rem] text-niebla">
                  {formatearEuros(calculado.costePorUnidad)} por {palabras.singular}
                </span>
              )}
            </span>
          </div>
        </div>
        {calculo.error && <p className="mt-2 text-[0.95rem] text-frambuesa-oscura">No se puede calcular el coste: {calculo.error}</p>}
        <p className="mt-2 text-[0.95rem] text-niebla">
          La receta guarda las cantidades, no los precios: el coste sale siempre de tus últimas compras.
        </p>
        {errores.ingredientes && <p className="mt-2 text-[0.95rem] text-frambuesa-oscura">{errores.ingredientes}</p>}
        {sinCantidad > 0 && (
          <p className="mt-2 text-[0.95rem] text-frambuesa-oscura">
            {sinCantidad === 1 ? "Hay 1 ingrediente sin cantidad: no se guardará." : `Hay ${sinCantidad} ingredientes sin cantidad: no se guardarán.`}
          </p>
        )}
      </section>

      <AvisoError mensaje={error} />
      <PieFormulario>
        <button type="submit" className="boton" disabled={enviando}>
          {enviando ? "Guardando…" : receta ? "Guardar cambios" : "Guardar receta"}
        </button>
      </PieFormulario>
    </form>
  );
}
