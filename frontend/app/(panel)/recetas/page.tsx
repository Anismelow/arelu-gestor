"use client";

import Link from "next/link";

import { IconoFlecha } from "@/components/iconos";
import { Cabecera, Cargando, ErrorCarga, Seccion, Vacio } from "@/components/pantalla";
import { CANTIDAD_DE_VENTA } from "@/lib/formato";
import { useDatos } from "@/lib/hooks";
import type { Receta } from "@/lib/tipos";

export default function PaginaRecetas() {
  const recetas = useDatos<Receta[]>("/api/recetas");

  // Agrupadas por producto: "Tarta" → [bizcocho de chocolate, bizcocho de vainilla]
  const porProducto = new Map<string, Receta[]>();
  [...(recetas.datos ?? [])]
    .sort((a, b) => a.productoNombre.localeCompare(b.productoNombre, "es"))
    .forEach((receta) => porProducto.set(receta.productoNombre, [...(porProducto.get(receta.productoNombre) ?? []), receta]));

  const nueva = (
    <Link href="/recetas/nueva" className="boton">
      Nueva receta
    </Link>
  );

  return (
    <>
      <Cabecera
        titulo="Recetas"
        descripcion="Tus recetas de siempre. En la calculadora se ajustan solas a las personas o unidades de cada pedido."
        volverA={{ href: "/calculadora", texto: "Calcular" }}
        accion={nueva}
      />

      {recetas.cargando && <Cargando />}
      {recetas.error && <ErrorCarga mensaje={recetas.error} alReintentar={recetas.recargar} />}
      {recetas.datos?.length === 0 && (
        <Vacio
          texto="Guarda aquí las recetas que repites (el bizcocho de 10 personas, las galletas de 12…) y úsalas de base en la calculadora."
          accion={nueva}
        />
      )}

      {[...porProducto.entries()].map(([producto, lista]) => (
        <Seccion key={producto} titulo={producto}>
          <ul className="grupo">
            {lista.map((receta) => (
              <li key={receta.id}>
                <Link href={`/recetas/${receta.id}`} className="fila">
                  <span className="min-w-0">
                    <span className="block font-semibold">{receta.nombre}</span>
                    <span className="block text-[0.95rem] text-niebla">
                      Para {receta.rendimiento}{" "}
                      {receta.rendimiento === 1
                        ? CANTIDAD_DE_VENTA[receta.unidadVenta].singular
                        : CANTIDAD_DE_VENTA[receta.unidadVenta].plural}
                      , {receta.ingredientes.length} {receta.ingredientes.length === 1 ? "ingrediente" : "ingredientes"}
                    </span>
                  </span>
                  <IconoFlecha className="size-5 shrink-0 text-niebla" />
                </Link>
              </li>
            ))}
          </ul>
        </Seccion>
      ))}
    </>
  );
}
