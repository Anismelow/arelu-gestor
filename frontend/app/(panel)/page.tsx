"use client";

import Link from "next/link";
import { useState } from "react";

import { IconoCalcular, IconoFlecha, IconoIngredientes, IconoMas, IconoProductos } from "@/components/iconos";
import { Seccion } from "@/components/pantalla";
import { Precio } from "@/components/precio";
import { useSesion } from "@/components/sesion";
import { useDatos } from "@/lib/hooks";
import type { Configuracion, Ingrediente, Producto } from "@/lib/tipos";

export default function PaginaInicio() {
  const { usuario } = useSesion();
  const [hoy] = useState(() =>
    new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" }),
  );

  const configuracion = useDatos<Configuracion>("/api/configuracion");
  const ingredientes = useDatos<Ingrediente[]>("/api/ingredientes");
  const productos = useDatos<Producto[]>("/api/productos");

  const productosActivos = productos.datos?.filter((p) => p.activo).length;
  const ingredientesActivos = ingredientes.datos?.filter((i) => i.activo).length;

  return (
    <>
      <header className="mb-8">
        <p className="text-niebla first-letter:uppercase">{hoy}</p>
        <h1 className="titulo mt-1 text-[2.75rem] md:text-6xl">Hola, {usuario}</h1>
      </header>

      {/* Lo más característico del obrador: lo que vale una hora de trabajo */}
      <Seccion titulo="Lo que vale tu hora de trabajo">
        <div className="grupo flex flex-wrap items-end justify-between gap-4 p-5">
          {configuracion.datos ? (
            <>
              <div>
                <Precio valor={configuracion.datos.precioHora} unidad="h" tamano="lg" />
                <p className="mt-2 text-niebla">
                  Margen de beneficio:{" "}
                  <strong className="font-semibold text-mora">
                    {configuracion.datos.margenPorcentaje.toLocaleString("es-ES")} %
                  </strong>
                </p>
              </div>
              <Link href="/ajustes" className="boton boton-secundario">
                Cambiar
              </Link>
            </>
          ) : (
            <p className="text-niebla">{configuracion.error ?? "Cargando…"}</p>
          )}
        </div>
      </Seccion>

      <Seccion titulo="Atajos">
        <ul className="grupo">
          <li>
            <Link href="/calculadora" className="fila">
              <span className="flex items-center gap-3 font-semibold">
                <IconoCalcular />
                Calcular un precio
              </span>
              <IconoFlecha className="size-5 text-niebla" />
            </Link>
          </li>
          <li>
            <Link href="/compras/nueva" className="fila">
              <span className="flex items-center gap-3 font-semibold text-frambuesa">
                <IconoMas />
                Registrar una compra
              </span>
              <IconoFlecha className="size-5 text-niebla" />
            </Link>
          </li>
          <li>
            <Link href="/ingredientes" className="fila">
              <span className="flex items-center gap-3 font-semibold">
                <IconoIngredientes />
                Ingredientes
              </span>
              <span className="flex items-center gap-2 text-niebla">
                {ingredientesActivos !== undefined && `${ingredientesActivos} en la despensa`}
                <IconoFlecha className="size-5" />
              </span>
            </Link>
          </li>
          <li>
            <Link href="/productos" className="fila">
              <span className="flex items-center gap-3 font-semibold">
                <IconoProductos />
                Productos
              </span>
              <span className="flex items-center gap-2 text-niebla">
                {productosActivos !== undefined && `${productosActivos} a la venta`}
                <IconoFlecha className="size-5" />
              </span>
            </Link>
          </li>
        </ul>
      </Seccion>
    </>
  );
}
