"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

import { AvisoError, PieFormulario } from "@/components/formulario";
import { FormularioReceta } from "@/components/formulario-receta";
import { Hoja } from "@/components/hoja";
import { Cabecera, Cargando, ErrorCarga } from "@/components/pantalla";
import { api } from "@/lib/api";
import { useDatos, useEnvio } from "@/lib/hooks";
import type { Ingrediente, Producto, Receta } from "@/lib/tipos";

export default function PaginaReceta() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const receta = useDatos<Receta>(`/api/recetas/${id}`);
  const productos = useDatos<Producto[]>("/api/productos");
  const ingredientes = useDatos<Ingrediente[]>("/api/ingredientes");
  const [borrando, setBorrando] = useState(false);

  const conError = [receta, productos, ingredientes].find((c) => c.error);
  if (conError?.error) {
    return <ErrorCarga mensaje={conError.error} alReintentar={conError.recargar} />;
  }
  if (!receta.datos || !productos.datos || !ingredientes.datos) {
    return <Cargando />;
  }

  return (
    <>
      <Cabecera
        titulo={receta.datos.nombre}
        volverA={{ href: "/recetas", texto: "Recetas" }}
        accion={
          <button type="button" className="boton boton-secundario text-frambuesa-oscura" onClick={() => setBorrando(true)}>
            Borrar
          </button>
        }
      />
      {/* key: si se vuelve a cargar la receta, el formulario empieza de nuevo con los datos guardados */}
      <FormularioReceta
        key={receta.datos.id}
        receta={receta.datos}
        productos={productos.datos.filter((p) => p.activo)}
        ingredientes={ingredientes.datos.filter((i) => i.activo)}
        alTerminar={() => router.push("/recetas")}
      />

      <Hoja abierta={borrando} titulo="¿Borrar la receta?" alCerrar={() => setBorrando(false)}>
        <ConfirmarBorrado receta={receta.datos} alCancelar={() => setBorrando(false)} alBorrar={() => router.push("/recetas")} />
      </Hoja>
    </>
  );
}

function ConfirmarBorrado({ receta, alCancelar, alBorrar }: { receta: Receta; alCancelar: () => void; alBorrar: () => void }) {
  const { enviando, error, enviar } = useEnvio();
  return (
    <div className="space-y-5">
      <p>
        Se borrará «{receta.nombre}». Los pedidos que ya hiciste con ella no cambian: cada pedido guarda lo que costó ese
        día.
      </p>
      <AvisoError mensaje={error} />
      <PieFormulario>
        <button type="button" className="boton boton-secundario" onClick={alCancelar}>
          Cancelar
        </button>
        <button
          type="button"
          className="boton boton-peligro"
          disabled={enviando}
          onClick={() =>
            enviar(async () => {
              await api(`/api/recetas/${receta.id}`, "DELETE");
              alBorrar();
            })
          }
        >
          {enviando ? "Borrando…" : "Borrar receta"}
        </button>
      </PieFormulario>
    </div>
  );
}
