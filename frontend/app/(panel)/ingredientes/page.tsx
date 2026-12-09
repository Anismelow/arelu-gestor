"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import { AvisoError, Campo, Opciones, PieFormulario } from "@/components/formulario";
import { Hoja } from "@/components/hoja";
import { IconoFlecha } from "@/components/iconos";
import { Cabecera, Cargando, ErrorCarga, Vacio } from "@/components/pantalla";
import { api } from "@/lib/api";
import { NOMBRE_TIPO_MEDIDA } from "@/lib/formato";
import { useDatos, useEnvio } from "@/lib/hooks";
import type { Ingrediente, TipoMedida } from "@/lib/tipos";

export default function PaginaIngredientes() {
  const ingredientes = useDatos<Ingrediente[]>("/api/ingredientes");
  const [busqueda, setBusqueda] = useState("");
  const [creando, setCreando] = useState(false);

  // Filtrar en el navegador: la lista ya está cargada entera, no hace falta preguntar al servidor
  const texto = busqueda.trim().toLowerCase();
  const visibles = ingredientes.datos?.filter((i) => i.nombre.toLowerCase().includes(texto)) ?? [];
  const activos = visibles.filter((i) => i.activo);
  const retirados = visibles.filter((i) => !i.activo);

  const botonAnadir = (
    <button type="button" className="boton" onClick={() => setCreando(true)}>
      Añadir ingrediente
    </button>
  );

  return (
    <>
      <Cabecera
        titulo="Ingredientes"
        descripcion="Toca uno para ver sus compras y lo que te cuesta."
        accion={ingredientes.datos?.length ? botonAnadir : undefined}
      />

      {ingredientes.cargando && <Cargando />}
      {ingredientes.error && <ErrorCarga mensaje={ingredientes.error} alReintentar={ingredientes.recargar} />}

      {ingredientes.datos?.length === 0 && (
        <Vacio texto="Aún no hay ingredientes. Añade el primero (harina, mantequilla, huevos…)." accion={botonAnadir} />
      )}

      {Boolean(ingredientes.datos?.length) && (
        <>
          <label className="mb-4 block">
            <span className="sr-only">Buscar ingrediente</span>
            <input
              type="search"
              className="entrada"
              placeholder="Buscar ingrediente"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </label>

          {visibles.length === 0 && <p className="py-6 text-center text-niebla">Ningún ingrediente se llama así.</p>}
          {activos.length > 0 && <ListaIngredientes ingredientes={activos} />}
          {retirados.length > 0 && (
            <section className="mt-9">
              <h2 className="subtitulo-seccion">Retirados (ya no los usas, pero se guarda su historial)</h2>
              <ListaIngredientes ingredientes={retirados} />
            </section>
          )}
        </>
      )}

      <Hoja abierta={creando} titulo="Nuevo ingrediente" alCerrar={() => setCreando(false)}>
        <FormularioIngrediente
          alGuardar={() => {
            setCreando(false);
            ingredientes.recargar();
          }}
          alCancelar={() => setCreando(false)}
        />
      </Hoja>
    </>
  );
}

function ListaIngredientes({ ingredientes }: { ingredientes: Ingrediente[] }) {
  return (
    <ul className="grupo">
      {ingredientes.map((ingrediente) => (
        <li key={ingrediente.id}>
          <Link href={`/ingredientes/${ingrediente.id}`} className="fila">
            <span className={`font-semibold ${ingrediente.activo ? "" : "text-niebla"}`}>{ingrediente.nombre}</span>
            <span className="flex items-center gap-2 text-niebla">
              {NOMBRE_TIPO_MEDIDA[ingrediente.tipoMedida]}
              <IconoFlecha className="size-5" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function FormularioIngrediente({ alGuardar, alCancelar }: { alGuardar: () => void; alCancelar: () => void }) {
  const [nombre, setNombre] = useState("");
  const [tipoMedida, setTipoMedida] = useState<TipoMedida | null>(null);
  const { enviando, error, errores, enviar } = useEnvio();

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    enviar(async () => {
      await api("/api/ingredientes", "POST", { nombre, tipoMedida });
      alGuardar();
    });
  }

  return (
    <form onSubmit={guardar} className="space-y-5" noValidate>
      <Campo etiqueta="Nombre" error={errores.nombre}>
        <input
          className="entrada"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Por ejemplo, harina de trigo"
          autoFocus
          aria-invalid={Boolean(errores.nombre)}
        />
      </Campo>
      <Opciones
        etiqueta="¿Cómo lo compras?"
        opciones={[
          { valor: "PESO", texto: "Por peso" },
          { valor: "VOLUMEN", texto: "Por volumen" },
          { valor: "UNIDAD", texto: "Por unidades" },
        ]}
        valor={tipoMedida}
        alCambiar={setTipoMedida}
        error={errores.tipoMedida}
      />
      <AvisoError mensaje={error} />
      <PieFormulario>
        <button type="button" className="boton boton-secundario" onClick={alCancelar}>
          Cancelar
        </button>
        <button type="submit" className="boton" disabled={enviando}>
          {enviando ? "Guardando…" : "Añadir ingrediente"}
        </button>
      </PieFormulario>
    </form>
  );
}
