"use client";

import { useRouter } from "next/navigation";

import { FormularioReceta } from "@/components/formulario-receta";
import { Cabecera, Cargando, ErrorCarga } from "@/components/pantalla";
import { useDatos } from "@/lib/hooks";
import type { Ingrediente, Producto } from "@/lib/tipos";

export default function PaginaNuevaReceta() {
  const router = useRouter();
  const productos = useDatos<Producto[]>("/api/productos");
  const ingredientes = useDatos<Ingrediente[]>("/api/ingredientes");

  const conError = [productos, ingredientes].find((c) => c.error);

  return (
    <>
      <Cabecera titulo="Nueva receta" volverA={{ href: "/recetas", texto: "Recetas" }} />
      {conError?.error && <ErrorCarga mensaje={conError.error} alReintentar={conError.recargar} />}
      {!conError && (!productos.datos || !ingredientes.datos) && <Cargando />}
      {productos.datos && ingredientes.datos && (
        <FormularioReceta
          productos={productos.datos.filter((p) => p.activo)}
          ingredientes={ingredientes.datos.filter((i) => i.activo)}
          alTerminar={() => router.push("/recetas")}
        />
      )}
    </>
  );
}
