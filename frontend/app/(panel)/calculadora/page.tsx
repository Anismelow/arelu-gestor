"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { Campo } from "@/components/formulario";
import { Hoja } from "@/components/hoja";
import { IconoMas, IconoQuitar } from "@/components/iconos";
import { LineasIngredientes } from "@/components/lineas-ingredientes";
import { Cabecera, Cargando, ErrorCarga, Seccion, Vacio } from "@/components/pantalla";
import { Precio } from "@/components/precio";
import { useCalculoEnVivo, type PeticionPresupuesto } from "@/lib/calculo";
import { CANTIDAD_DE_VENTA, dineroATexto, formatearEuros, leerNumero, numeroATexto } from "@/lib/formato";
import { useDatos } from "@/lib/hooks";
import { lineasDeReceta, lineasParaEnviar, lineaVacia, nuevaClave, type LineaIngrediente } from "@/lib/lineas";
import type { ConceptoPorDefecto, Configuracion, Ingrediente, Producto, ProductoPresupuesto, Receta } from "@/lib/tipos";

import { FormularioCrearPedido, type ProductoDelPedido } from "./crear-pedido";
import { FormularioGuardarReceta, FormularioUsarReceta } from "./recetas";

/* =====================================================================
   La calculadora NO calcula nada: manda lo tecleado al backend
   (POST /api/presupuestos/calcular) y pinta lo que le devuelve.
   Una sola fórmula, en un solo sitio: el servidor.
   ===================================================================== */

// ---------- Lo que se teclea (como texto, tal cual se escribe) ----------

type BloqueProducto = { clave: number; productoId: string; cantidad: string; lineas: LineaIngrediente[] };
type Gasto = { clave: number; nombre: string; importe: string };

/** Qué bloque y qué líneas se mandaron, en orden: sirve para casar la respuesta con cada fila. */
type Mapa = { bloque: number; lineas: number[] }[];

/** Qué hoja está abierta (y para qué producto). */
type HojaAbierta = { tipo: "usar-receta" | "guardar-receta"; bloque: number } | { tipo: "crear-pedido" } | null;

function bloqueVacio(): BloqueProducto {
  return { clave: nuevaClave(), productoId: "", cantidad: "", lineas: [lineaVacia()] };
}

function gastosIniciales(conceptos: ConceptoPorDefecto[]): Gasto[] {
  return conceptos.map((c) => ({ clave: nuevaClave(), nombre: c.nombre, importe: dineroATexto(c.importe) }));
}

/** "20" → 20; vacío, "0", "2,5" o "abc" → null (para cuántos es tiene que ser un entero). */
function leerEntero(texto: string): number | null {
  const numero = leerNumero(texto);
  return numero !== null && Number.isInteger(numero) && numero > 0 ? numero : null;
}

// ---------- Página: carga lo necesario y monta la calculadora ----------

export default function PaginaCalculadora() {
  const configuracion = useDatos<Configuracion>("/api/configuracion");
  const conceptos = useDatos<ConceptoPorDefecto[]>("/api/conceptos-por-defecto");
  const productos = useDatos<Producto[]>("/api/productos");
  const ingredientes = useDatos<Ingrediente[]>("/api/ingredientes");
  const recetas = useDatos<Receta[]>("/api/recetas");

  const cargas = [configuracion, conceptos, productos, ingredientes, recetas];
  const conError = cargas.find((c) => c.error);
  if (conError?.error) {
    return <ErrorCarga mensaje={conError.error} alReintentar={() => cargas.forEach((c) => c.recargar())} />;
  }
  if (!configuracion.datos || !conceptos.datos || !productos.datos || !ingredientes.datos || !recetas.datos) {
    return <Cargando />;
  }

  const activos = productos.datos.filter((p) => p.activo);
  // Solo las recetas de productos que se siguen vendiendo
  const recetasUsables = recetas.datos.filter((r) => activos.some((p) => p.id === r.productoId));

  // Se monta cuando ya hay datos: así empieza con los gastos por defecto y tu precio por hora
  return (
    <Calculadora
      configuracion={configuracion.datos}
      conceptos={conceptos.datos}
      productos={activos}
      ingredientes={ingredientes.datos.filter((i) => i.activo)}
      recetas={recetasUsables}
      alCambiarRecetas={recetas.recargar}
    />
  );
}

// ---------- La calculadora ----------

function Calculadora({
  configuracion,
  conceptos,
  productos,
  ingredientes,
  recetas,
  alCambiarRecetas,
}: {
  configuracion: Configuracion;
  conceptos: ConceptoPorDefecto[];
  productos: Producto[];
  ingredientes: Ingrediente[];
  recetas: Receta[];
  alCambiarRecetas: () => void;
}) {
  const router = useRouter();
  const [bloques, setBloques] = useState<BloqueProducto[]>(() => [bloqueVacio()]);
  const [gastos, setGastos] = useState<Gasto[]>(() => gastosIniciales(conceptos));
  const [horas, setHoras] = useState("");
  const [precioHora, setPrecioHora] = useState(() => dineroATexto(configuracion.precioHora));
  const [margen, setMargen] = useState(() => numeroATexto(configuracion.margenPorcentaje));
  const [hoja, setHoja] = useState<HojaAbierta>(null);
  const [aviso, setAviso] = useState<{ bloque: number; texto: string } | null>(null);

  const tipoDe = useMemo(() => new Map(ingredientes.map((i) => [String(i.id), i.tipoMedida])), [ingredientes]);
  const productoDe = useMemo(() => new Map(productos.map((p) => [String(p.id), p])), [productos]);

  // PREPARAR: la petición, solo con lo que está completo (una línea a medio escribir no se manda)
  const { peticion, mapa } = useMemo(() => {
    const mapa: Mapa = [];
    const productosPeticion: PeticionPresupuesto["productos"] = [];
    for (const bloque of bloques) {
      if (!productoDe.has(bloque.productoId)) continue;
      const { claves, ingredientes: paraEnviar } = lineasParaEnviar(bloque.lineas, tipoDe);
      mapa.push({ bloque: bloque.clave, lineas: claves });
      productosPeticion.push({
        productoId: Number(bloque.productoId),
        cantidad: leerEntero(bloque.cantidad),
        ingredientes: paraEnviar,
      });
    }
    const cuerpo: PeticionPresupuesto = {
      productos: productosPeticion,
      conceptos: gastos
        .filter((g) => g.nombre.trim() !== "" && leerNumero(g.importe) !== null)
        .map((g) => ({ nombre: g.nombre.trim(), importe: leerNumero(g.importe) })),
      horas: leerNumero(horas) ?? 0,
      precioHora: leerNumero(precioHora), // vacío → null → el backend usa la configuración
      margenPorcentaje: leerNumero(margen),
    };
    return { peticion: JSON.stringify(cuerpo), mapa };
  }, [bloques, gastos, horas, precioHora, margen, tipoDe, productoDe]);

  // EJECUTAR: en el backend, 350 ms después de dejar de teclear
  const { resultado, error: errorCalculo, calculando } = useCalculoEnVivo(peticion, mapa);

  // Casar la respuesta con cada fila (por su clave, que no cambia aunque se añadan o quiten filas)
  const importePorLinea = new Map<number, number>();
  const productoPorBloque = new Map<number, ProductoPresupuesto>();
  resultado?.contexto.forEach((m, i) => {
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

  function cambiarGasto(clave: number, cambios: Partial<Gasto>) {
    setGastos((actuales) => actuales.map((g) => (g.clave === clave ? { ...g, ...cambios } : g)));
  }

  function usarReceta(bloque: number, receta: Receta, cantidad: number) {
    const lineas = lineasDeReceta(receta, cantidad / receta.rendimiento);
    cambiarBloque(bloque, {
      productoId: String(receta.productoId),
      cantidad: String(cantidad),
      lineas: lineas.length > 0 ? lineas : [lineaVacia()],
    });
    setAviso({ bloque, texto: `Cargada «${receta.nombre}». Cambia o añade lo que este pedido lleve distinto.` });
    setHoja(null);
  }

  function empezarDeNuevo() {
    setBloques([bloqueVacio()]);
    setGastos(gastosIniciales(conceptos));
    setHoras("");
    setPrecioHora(dineroATexto(configuracion.precioHora));
    setMargen(numeroATexto(configuracion.margenPorcentaje));
    setAviso(null);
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
  // Para el pedido: los productos en el MISMO orden que se mandaron al calcular
  const productosDelPedido: ProductoDelPedido[] = mapa.flatMap(({ bloque: clave }) => {
    const bloque = bloques.find((b) => b.clave === clave);
    const producto = bloque && productoDe.get(bloque.productoId);
    return bloque && producto
      ? [{ clave, nombre: producto.nombre, unidadVenta: producto.unidadVenta, cantidad: leerEntero(bloque.cantidad) }]
      : [];
  });
  const sePuedeCrearPedido = Boolean(datos) && !calculando && !errorCalculo && productosDelPedido.length > 0;
  const bloqueDeLaHoja = hoja && hoja.tipo !== "crear-pedido" ? bloques.find((b) => b.clave === hoja.bloque) : undefined;
  const productoDeLaHoja = bloqueDeLaHoja && productoDe.get(bloqueDeLaHoja.productoId);

  return (
    <>
      <Cabecera
        titulo="Calcular precio"
        descripcion="Empieza de cero o desde una receta. El precio se calcula solo."
        accion={
          <div className="flex flex-wrap gap-3">
            <Link href="/recetas" className="boton boton-secundario">
              Recetas
            </Link>
            <button type="button" className="boton boton-secundario" onClick={empezarDeNuevo}>
              Empezar de nuevo
            </button>
          </div>
        }
      />

      {/* ---------- Productos con sus ingredientes ---------- */}
      <div className="space-y-5">
        {bloques.map((bloque, indice) => {
          const producto = productoDe.get(bloque.productoId);
          const calculado = productoPorBloque.get(bloque.clave);
          const palabras = producto ? CANTIDAD_DE_VENTA[producto.unidadVenta] : null;
          const completas = lineasParaEnviar(bloque.lineas, tipoDe).ingredientes.length;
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

              {/* Recetas: usar una como base o guardar lo apuntado para la próxima vez */}
              {(recetas.length > 0 || (producto && completas > 0)) && (
                <div className="flex flex-wrap gap-2 border-b border-linea px-4 py-3">
                  {recetas.length > 0 && (
                    <button
                      type="button"
                      className="boton boton-secundario flex-1 sm:flex-none"
                      onClick={() => setHoja({ tipo: "usar-receta", bloque: bloque.clave })}
                    >
                      Usar receta
                    </button>
                  )}
                  {producto && completas > 0 && (
                    <button
                      type="button"
                      className="boton boton-secundario flex-1 sm:flex-none"
                      onClick={() => setHoja({ tipo: "guardar-receta", bloque: bloque.clave })}
                    >
                      Guardar receta
                    </button>
                  )}
                </div>
              )}
              {aviso?.bloque === bloque.clave && (
                <p role="status" className="aviso-ok mx-4 mt-3">
                  {aviso.texto}
                </p>
              )}

              {!producto ? (
                <p className="p-4 text-niebla">
                  {recetas.length > 0
                    ? "Elige el producto, o usa una receta para rellenarlo de golpe."
                    : "Elige el producto para apuntar lo que gastas en él."}
                </p>
              ) : (
                <>
                  <LineasIngredientes
                    lineas={bloque.lineas}
                    ingredientes={ingredientes}
                    importes={importePorLinea}
                    alCambiar={(lineas) => cambiarBloque(bloque.clave, { lineas })}
                  />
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

      {/* ---------- El precio, siempre a la vista, con el paso siguiente: crear el pedido ---------- */}
      <div className="sticky bottom-[calc(6.25rem+env(safe-area-inset-bottom))] z-30 mt-6 lg:bottom-6">
        <div
          className="flex items-center justify-between gap-3 rounded-2xl bg-mora py-3 pr-3 pl-5 text-blanco shadow-[0_12px_30px_-12px_rgb(46_26_47/0.7)]"
          aria-live="polite"
        >
          <div className="min-w-0">
            <p className="text-[0.95rem] text-blanco/70">{errorCalculo ? "Revisa el desglose" : "Precio sugerido"}</p>
            <Precio valor={datos?.precioSugerido ?? 0} tamano="md" className={calculando ? "opacity-60" : ""} />
          </div>
          <button
            type="button"
            className="boton boton-acento shrink-0"
            disabled={!sePuedeCrearPedido}
            onClick={() => setHoja({ tipo: "crear-pedido" })}
          >
            Crear pedido
          </button>
        </div>
      </div>

      {/* ---------- Hojas ---------- */}
      <Hoja abierta={hoja?.tipo === "usar-receta"} titulo="Usar una receta" alCerrar={() => setHoja(null)}>
        {bloqueDeLaHoja && (
          <FormularioUsarReceta
            recetas={recetas}
            cantidadActual={bloqueDeLaHoja.cantidad}
            reemplaza={lineasParaEnviar(bloqueDeLaHoja.lineas, tipoDe).ingredientes.length > 0}
            alUsar={(receta, cantidad) => usarReceta(bloqueDeLaHoja.clave, receta, cantidad)}
            alCancelar={() => setHoja(null)}
          />
        )}
      </Hoja>

      <Hoja abierta={hoja?.tipo === "guardar-receta"} titulo="Guardar como receta" alCerrar={() => setHoja(null)}>
        {bloqueDeLaHoja && productoDeLaHoja && (
          <FormularioGuardarReceta
            producto={productoDeLaHoja}
            cantidadActual={bloqueDeLaHoja.cantidad}
            ingredientes={lineasParaEnviar(bloqueDeLaHoja.lineas, tipoDe).ingredientes}
            alGuardar={(receta) => {
              setAviso({ bloque: bloqueDeLaHoja.clave, texto: `Guardada como «${receta.nombre}». Ya la puedes usar de base.` });
              setHoja(null);
              alCambiarRecetas();
            }}
            alCancelar={() => setHoja(null)}
          />
        )}
      </Hoja>

      <Hoja abierta={hoja?.tipo === "crear-pedido"} titulo="Nuevo pedido" alCerrar={() => setHoja(null)}>
        {datos && (
          <FormularioCrearPedido
            productos={productosDelPedido}
            presupuesto={peticion}
            precioSugerido={datos.precioSugerido}
            alCancelar={() => setHoja(null)}
            alCrear={(pedido) => router.push(`/pedidos/${pedido.id}?creado=1`)}
          />
        )}
      </Hoja>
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
