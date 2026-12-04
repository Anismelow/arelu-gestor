"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

import { Campo } from "@/components/formulario";
import { IconoMas, IconoQuitar } from "@/components/iconos";
import { Cabecera, Cargando, ErrorCarga, Seccion, Vacio } from "@/components/pantalla";
import { Precio } from "@/components/precio";
import { api, ApiError } from "@/lib/api";
import {
  CANTIDAD_DE_VENTA,
  formatearEuros,
  leerNumero,
  NOMBRE_UNIDAD,
  UNIDAD_DE_CONSUMO,
  UNIDADES_POR_TIPO,
} from "@/lib/formato";
import { useDatos } from "@/lib/hooks";
import type {
  ConceptoPorDefecto,
  Configuracion,
  Ingrediente,
  Presupuesto,
  Producto,
  ProductoPresupuesto,
  TipoMedida,
  UnidadMedida,
} from "@/lib/tipos";

/* =====================================================================
   La calculadora NO calcula nada: manda lo tecleado al backend
   (POST /api/presupuestos/calcular) y pinta lo que le devuelve.
   Una sola fórmula, en un solo sitio: el servidor.
   ===================================================================== */

// ---------- Lo que se teclea (como texto, tal cual lo escribe tu madre) ----------

type LineaIngrediente = { clave: number; ingredienteId: string; cantidad: string; unidad: UnidadMedida | null };
type BloqueProducto = { clave: number; productoId: string; cantidad: string; lineas: LineaIngrediente[] };
type Gasto = { clave: number; nombre: string; importe: string };

/** Qué bloque y qué líneas se mandaron, en orden: sirve para casar la respuesta con cada fila. */
type Mapa = { bloque: number; lineas: number[] }[];

let contador = 0;
/** Un identificador estable para cada fila: React lo necesita para no mezclarlas al añadir o quitar. */
function nuevaClave(): number {
  contador += 1;
  return contador;
}

function lineaVacia(): LineaIngrediente {
  return { clave: nuevaClave(), ingredienteId: "", cantidad: "", unidad: null };
}

function bloqueVacio(): BloqueProducto {
  return { clave: nuevaClave(), productoId: "", cantidad: "", lineas: [lineaVacia()] };
}

function gastosIniciales(conceptos: ConceptoPorDefecto[]): Gasto[] {
  return conceptos.map((c) => ({ clave: nuevaClave(), nombre: c.nombre, importe: dineroATexto(c.importe) }));
}

function dineroATexto(valor: number): string {
  return valor.toFixed(2).replace(".", ",");
}

function numeroATexto(valor: number): string {
  return String(valor).replace(".", ",");
}

/** Si se cambia de ingrediente, la unidad elegida puede dejar de valer: entonces se usa la de consumo (g, ml, ud.). */
function unidadDe(linea: LineaIngrediente, tipo: TipoMedida | undefined): UnidadMedida | null {
  if (!tipo) return null;
  return linea.unidad && UNIDADES_POR_TIPO[tipo].includes(linea.unidad) ? linea.unidad : UNIDAD_DE_CONSUMO[tipo];
}

function mensajeDeCalculo(error: unknown): string {
  if (error instanceof ApiError) {
    // En un error de validación, el primer campo que falla dice más que "hay campos no válidos"
    const primero = error.errores ? Object.values(error.errores)[0] : undefined;
    return primero ?? error.message;
  }
  return "No hay conexión con el servidor.";
}

// ---------- Página: carga lo necesario y monta la calculadora ----------

export default function PaginaCalculadora() {
  const configuracion = useDatos<Configuracion>("/api/configuracion");
  const conceptos = useDatos<ConceptoPorDefecto[]>("/api/conceptos-por-defecto");
  const productos = useDatos<Producto[]>("/api/productos");
  const ingredientes = useDatos<Ingrediente[]>("/api/ingredientes");

  const cargas = [configuracion, conceptos, productos, ingredientes];
  const conError = cargas.find((c) => c.error);
  if (conError?.error) {
    return <ErrorCarga mensaje={conError.error} alReintentar={() => cargas.forEach((c) => c.recargar())} />;
  }
  if (!configuracion.datos || !conceptos.datos || !productos.datos || !ingredientes.datos) {
    return <Cargando />;
  }

  // Se monta cuando ya hay datos: así empieza con los gastos por defecto y tu precio por hora
  return (
    <Calculadora
      configuracion={configuracion.datos}
      conceptos={conceptos.datos}
      productos={productos.datos.filter((p) => p.activo)}
      ingredientes={ingredientes.datos.filter((i) => i.activo)}
    />
  );
}

// ---------- La calculadora ----------

function Calculadora({
  configuracion,
  conceptos,
  productos,
  ingredientes,
}: {
  configuracion: Configuracion;
  conceptos: ConceptoPorDefecto[];
  productos: Producto[];
  ingredientes: Ingrediente[];
}) {
  const [bloques, setBloques] = useState<BloqueProducto[]>(() => [bloqueVacio()]);
  const [gastos, setGastos] = useState<Gasto[]>(() => gastosIniciales(conceptos));
  const [horas, setHoras] = useState("");
  const [precioHora, setPrecioHora] = useState(() => dineroATexto(configuracion.precioHora));
  const [margen, setMargen] = useState(() => numeroATexto(configuracion.margenPorcentaje));

  const [resultado, setResultado] = useState<{ datos: Presupuesto; mapa: Mapa } | null>(null);
  const [errorCalculo, setErrorCalculo] = useState<string | null>(null);
  const [peticionCalculada, setPeticionCalculada] = useState<string | null>(null);
  const ultimaPeticion = useRef("");

  const tipoDe = useMemo(() => new Map(ingredientes.map((i) => [String(i.id), i.tipoMedida])), [ingredientes]);
  const productoDe = useMemo(() => new Map(productos.map((p) => [String(p.id), p])), [productos]);

  // PREPARAR: la petición, solo con lo que está completo (una línea a medio escribir no se manda)
  const { peticion, mapa } = useMemo(() => {
    const mapa: Mapa = [];
    const productosPeticion = [];
    for (const bloque of bloques) {
      if (!bloque.productoId) continue;
      const completas = bloque.lineas.filter((l) => l.ingredienteId && (leerNumero(l.cantidad) ?? 0) > 0);
      const cantidad = leerNumero(bloque.cantidad);
      mapa.push({ bloque: bloque.clave, lineas: completas.map((l) => l.clave) });
      productosPeticion.push({
        productoId: Number(bloque.productoId),
        cantidad: cantidad !== null && Number.isInteger(cantidad) && cantidad > 0 ? cantidad : null,
        ingredientes: completas.map((l) => ({
          ingredienteId: Number(l.ingredienteId),
          cantidad: leerNumero(l.cantidad),
          unidad: unidadDe(l, tipoDe.get(l.ingredienteId)),
        })),
      });
    }
    const conceptosPeticion = gastos
      .filter((g) => g.nombre.trim() !== "" && leerNumero(g.importe) !== null)
      .map((g) => ({ nombre: g.nombre.trim(), importe: leerNumero(g.importe) }));

    const peticion = JSON.stringify({
      productos: productosPeticion,
      conceptos: conceptosPeticion,
      horas: leerNumero(horas) ?? 0,
      precioHora: leerNumero(precioHora), // vacío → null → el backend usa la configuración
      margenPorcentaje: leerNumero(margen),
    });
    return { peticion, mapa };
  }, [bloques, gastos, horas, precioHora, margen, tipoDe]);

  // EJECUTAR: cada vez que cambia algo, se espera 350 ms a que deje de teclear ("debounce") y se calcula
  useEffect(() => {
    ultimaPeticion.current = peticion;
    const temporizador = setTimeout(() => {
      api<Presupuesto>("/api/presupuestos/calcular", "POST", JSON.parse(peticion))
        .then((datos) => {
          if (ultimaPeticion.current !== peticion) return; // llegó tarde: ya hay otra más nueva
          setResultado({ datos, mapa });
          setErrorCalculo(null);
          setPeticionCalculada(peticion);
        })
        .catch((error) => {
          if (ultimaPeticion.current !== peticion) return;
          setErrorCalculo(mensajeDeCalculo(error));
          setPeticionCalculada(peticion);
        });
    }, 350);
    return () => clearTimeout(temporizador);
  }, [peticion, mapa]);

  const calculando = peticionCalculada !== peticion;

  // Casar la respuesta con cada fila (por su clave, que no cambia aunque se añadan o quiten filas)
  const importePorLinea = new Map<number, number>();
  const productoPorBloque = new Map<number, ProductoPresupuesto>();
  resultado?.mapa.forEach((m, i) => {
    const producto = resultado.datos.productos[i];
    if (!producto) return;
    productoPorBloque.set(m.bloque, producto);
    m.lineas.forEach((clave, j) => {
      const linea = producto.ingredientes[j];
      if (linea) importePorLinea.set(clave, linea.importe);
    });
  });

  // ---------- Cambios en el formulario ----------

  function cambiarBloque(clave: number, cambios: Partial<BloqueProducto>) {
    setBloques((actuales) => actuales.map((b) => (b.clave === clave ? { ...b, ...cambios } : b)));
  }

  function cambiarLinea(bloque: number, linea: number, cambios: Partial<LineaIngrediente>) {
    setBloques((actuales) =>
      actuales.map((b) =>
        b.clave !== bloque ? b : { ...b, lineas: b.lineas.map((l) => (l.clave === linea ? { ...l, ...cambios } : l)) },
      ),
    );
  }

  function anadirLinea(bloque: number) {
    setBloques((actuales) => actuales.map((b) => (b.clave === bloque ? { ...b, lineas: [...b.lineas, lineaVacia()] } : b)));
  }

  function quitarLinea(bloque: number, linea: number) {
    setBloques((actuales) =>
      actuales.map((b) => (b.clave === bloque ? { ...b, lineas: b.lineas.filter((l) => l.clave !== linea) } : b)),
    );
  }

  function cambiarGasto(clave: number, cambios: Partial<Gasto>) {
    setGastos((actuales) => actuales.map((g) => (g.clave === clave ? { ...g, ...cambios } : g)));
  }

  function empezarDeNuevo() {
    setBloques([bloqueVacio()]);
    setGastos(gastosIniciales(conceptos));
    setHoras("");
    setPrecioHora(dineroATexto(configuracion.precioHora));
    setMargen(numeroATexto(configuracion.margenPorcentaje));
  }

  if (productos.length === 0) {
    return (
      <>
        <Cabecera titulo="Calcular precio" />
        <Vacio
          texto="Para calcular un precio, primero añade lo que vendes (tartas, galletas…)."
          accion={
            <Link href="/productos" className="boton">
              Ir a productos
            </Link>
          }
        />
      </>
    );
  }

  const datos = resultado?.datos;

  return (
    <>
      <Cabecera
        titulo="Calcular precio"
        descripcion="Añade lo que lleva el encargo. El precio se calcula solo."
        accion={
          <button type="button" className="boton boton-secundario" onClick={empezarDeNuevo}>
            Empezar de nuevo
          </button>
        }
      />

      {/* ---------- Productos con sus ingredientes ---------- */}
      <div className="space-y-5">
        {bloques.map((bloque, indice) => {
          const producto = productoDe.get(bloque.productoId);
          const calculado = productoPorBloque.get(bloque.clave);
          const palabras = producto ? CANTIDAD_DE_VENTA[producto.unidadVenta] : null;
          return (
            <section key={bloque.clave} className="grupo" aria-label={`Producto ${indice + 1}`}>
              <div className="flex flex-wrap items-end gap-3 border-b border-linea p-4">
                <label className="min-w-0 flex-[1_1_12rem]">
                  <span className="mb-1.5 block font-semibold">Producto</span>
                  <select
                    className="entrada"
                    value={bloque.productoId}
                    onChange={(e) => cambiarBloque(bloque.clave, { productoId: e.target.value })}
                  >
                    <option value="">Elige un producto</option>
                    {productos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nombre}
                      </option>
                    ))}
                  </select>
                </label>
                {palabras && (
                  <label className="w-32">
                    <span className="mb-1.5 block font-semibold first-letter:uppercase">{palabras.plural}</span>
                    <input
                      className="entrada"
                      inputMode="numeric"
                      placeholder="Ej. 20"
                      value={bloque.cantidad}
                      onChange={(e) => cambiarBloque(bloque.clave, { cantidad: e.target.value })}
                    />
                  </label>
                )}
                {bloques.length > 1 && (
                  <button
                    type="button"
                    className="grid size-12 place-items-center rounded-xl text-niebla hover:bg-azucar"
                    aria-label={`Quitar ${producto?.nombre ?? "este producto"}`}
                    onClick={() => setBloques((actuales) => actuales.filter((b) => b.clave !== bloque.clave))}
                  >
                    <IconoQuitar />
                  </button>
                )}
              </div>

              {!producto ? (
                <p className="p-4 text-niebla">Elige el producto para apuntar lo que gastas en él.</p>
              ) : (
                <>
                  <ul>
                    {bloque.lineas.map((linea) => {
                      const tipo = tipoDe.get(linea.ingredienteId);
                      const unidad = unidadDe(linea, tipo);
                      const importe = importePorLinea.get(linea.clave);
                      const nombre = ingredientes.find((i) => String(i.id) === linea.ingredienteId)?.nombre;
                      return (
                        <li key={linea.clave} className="flex flex-wrap items-center gap-2 border-b border-linea px-4 py-3">
                          <select
                            className="entrada min-w-0 flex-[1_1_100%] sm:flex-[1_1_0]"
                            aria-label="Ingrediente"
                            value={linea.ingredienteId}
                            onChange={(e) => cambiarLinea(bloque.clave, linea.clave, { ingredienteId: e.target.value })}
                          >
                            <option value="">Elige un ingrediente</option>
                            {ingredientes.map((i) => (
                              <option key={i.id} value={i.id}>
                                {i.nombre}
                              </option>
                            ))}
                          </select>
                          <input
                            className="entrada w-24"
                            inputMode="decimal"
                            placeholder="Cantidad"
                            aria-label={`Cantidad${nombre ? ` de ${nombre}` : ""}`}
                            value={linea.cantidad}
                            onChange={(e) => cambiarLinea(bloque.clave, linea.clave, { cantidad: e.target.value })}
                          />
                          <select
                            className="entrada w-20"
                            aria-label="Unidad"
                            disabled={!tipo}
                            value={unidad ?? ""}
                            onChange={(e) => cambiarLinea(bloque.clave, linea.clave, { unidad: e.target.value as UnidadMedida })}
                          >
                            {!tipo && <option value="">—</option>}
                            {tipo &&
                              UNIDADES_POR_TIPO[tipo].map((u) => (
                                <option key={u} value={u}>
                                  {NOMBRE_UNIDAD[u]}
                                </option>
                              ))}
                          </select>
                          <span className="ml-auto min-w-16 text-right font-semibold tabular-nums">
                            {importe !== undefined ? formatearEuros(importe) : "—"}
                          </span>
                          <button
                            type="button"
                            className="grid size-11 place-items-center rounded-xl text-niebla hover:bg-azucar"
                            aria-label={`Quitar ${nombre ?? "esta línea"}`}
                            onClick={() => quitarLinea(bloque.clave, linea.clave)}
                          >
                            <IconoQuitar className="size-5" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="px-4 py-3">
                    <button type="button" className="boton boton-secundario" onClick={() => anadirLinea(bloque.clave)}>
                      <IconoMas className="size-5" />
                      Añadir ingrediente
                    </button>
                  </div>
                  <div className="flex items-start justify-between gap-4 border-t border-linea bg-azucar px-4 py-3">
                    <span className="font-semibold">Coste de los ingredientes</span>
                    <span className="shrink-0 whitespace-nowrap text-right">
                      <strong className="block font-semibold tabular-nums">
                        {calculado ? formatearEuros(calculado.subtotal) : "—"}
                      </strong>
                      {calculado?.costePorUnidad != null && palabras && (
                        <span className="block text-[0.95rem] text-niebla">
                          {formatearEuros(calculado.costePorUnidad)} por {palabras.singular}
                        </span>
                      )}
                    </span>
                  </div>
                </>
              )}
            </section>
          );
        })}
      </div>

      <button
        type="button"
        className="boton boton-secundario mt-4 w-full sm:w-auto"
        onClick={() => setBloques((actuales) => [...actuales, bloqueVacio()])}
      >
        <IconoMas className="size-5" />
        Añadir otro producto
      </button>

      {/* ---------- Gastos: los de por defecto y los que se añaden a mano ---------- */}
      <Seccion titulo="Gastos (luz, agua, caja, decoración…)" className="mt-10">
        <ul className="grupo">
          {gastos.map((gasto) => (
            <li key={gasto.clave} className="flex items-center gap-2 px-4 py-3">
              <input
                className="entrada min-w-0 flex-1"
                aria-label="Nombre del gasto"
                placeholder="Por ejemplo, caja para llevar"
                value={gasto.nombre}
                onChange={(e) => cambiarGasto(gasto.clave, { nombre: e.target.value })}
              />
              <input
                className="entrada w-28 text-right"
                inputMode="decimal"
                aria-label={`Importe de ${gasto.nombre || "este gasto"} (€)`}
                placeholder="0,00 €"
                value={gasto.importe}
                onChange={(e) => cambiarGasto(gasto.clave, { importe: e.target.value })}
              />
              <button
                type="button"
                className="grid size-11 shrink-0 place-items-center rounded-xl text-niebla hover:bg-azucar"
                aria-label={`Quitar ${gasto.nombre || "este gasto"}`}
                onClick={() => setGastos((actuales) => actuales.filter((g) => g.clave !== gasto.clave))}
              >
                <IconoQuitar className="size-5" />
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="boton boton-secundario mt-3 w-full sm:w-auto"
          onClick={() => setGastos((actuales) => [...actuales, { clave: nuevaClave(), nombre: "", importe: "" }])}
        >
          <IconoMas className="size-5" />
          Añadir gasto
        </button>
      </Seccion>

      {/* ---------- Trabajo y margen ---------- */}
      <Seccion titulo="Tu trabajo y tu margen">
        <div className="grupo grid gap-5 p-5 sm:grid-cols-3">
          <Campo etiqueta="Horas">
            <input className="entrada" inputMode="decimal" placeholder="Ej. 3" value={horas} onChange={(e) => setHoras(e.target.value)} />
          </Campo>
          <Campo etiqueta="Precio por hora (€)">
            <input className="entrada" inputMode="decimal" value={precioHora} onChange={(e) => setPrecioHora(e.target.value)} />
          </Campo>
          <Campo etiqueta="Margen (%)">
            <input className="entrada" inputMode="decimal" value={margen} onChange={(e) => setMargen(e.target.value)} />
          </Campo>
        </div>
      </Seccion>

      {/* ---------- Desglose ---------- */}
      <Seccion titulo="Desglose">
        {errorCalculo && (
          <p role="alert" className="aviso-error mb-3">
            No se puede calcular: {errorCalculo}
          </p>
        )}
        <dl className={`grupo ${calculando ? "opacity-60" : ""}`}>
          <FilaDesglose texto="Ingredientes" valor={datos?.totalIngredientes} />
          <FilaDesglose texto="Gastos" valor={datos?.totalConceptos} />
          <FilaDesglose
            texto="Mano de obra"
            detalle={datos ? `${numeroATexto(datos.horas)} h × ${formatearEuros(datos.precioHora)}` : undefined}
            valor={datos?.manoDeObra}
          />
          <FilaDesglose texto="Coste total" valor={datos?.costeTotal} destacada />
          <FilaDesglose
            texto="Tu beneficio"
            detalle={datos ? `margen del ${numeroATexto(datos.margenPorcentaje)} %` : undefined}
            valor={datos?.beneficio}
          />
          <FilaDesglose texto="Precio sugerido" valor={datos?.precioSugerido} destacada />
        </dl>
        <p className="mt-2 text-[0.95rem] text-niebla">
          Los ingredientes se cuentan al precio más caro de sus 3 últimas compras, para no perder dinero si han subido.
        </p>
      </Seccion>

      {/* ---------- El precio, siempre a la vista (por encima de la barra y del botón + en el móvil) ---------- */}
      <div className="sticky bottom-[calc(6.25rem+env(safe-area-inset-bottom))] z-30 mt-6 lg:bottom-6">
        <div
          className="flex items-center justify-between gap-4 rounded-2xl bg-mora px-5 py-3 text-blanco shadow-[0_12px_30px_-12px_rgb(46_26_47/0.7)]"
          aria-live="polite"
        >
          <div>
            <p className="font-semibold">Precio sugerido</p>
            <p className="text-[0.95rem] text-blanco/70">
              {errorCalculo ? "Revisa el aviso del desglose" : datos ? `Te cuesta ${formatearEuros(datos.costeTotal)}` : "Calculando…"}
            </p>
          </div>
          <Precio valor={datos?.precioSugerido ?? 0} tamano="md" className={calculando ? "opacity-60" : ""} />
        </div>
      </div>
    </>
  );
}

function FilaDesglose({
  texto,
  detalle,
  valor,
  destacada = false,
}: {
  texto: string;
  detalle?: string;
  valor: number | undefined;
  destacada?: boolean;
}) {
  return (
    <div className={`fila border-b border-linea last:border-b-0 ${destacada ? "bg-azucar" : ""}`}>
      <dt>
        <span className={destacada ? "font-semibold" : ""}>{texto}</span>
        {detalle && <span className="block text-[0.95rem] text-niebla">{detalle}</span>}
      </dt>
      <dd className={`tabular-nums ${destacada ? "font-semibold" : ""}`}>{valor !== undefined ? formatearEuros(valor) : "—"}</dd>
    </div>
  );
}
