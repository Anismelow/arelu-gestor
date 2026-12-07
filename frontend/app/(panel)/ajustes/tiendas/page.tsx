"use client";

import { useState, type FormEvent } from "react";

import { AvisoError, Campo, PieFormulario } from "@/components/formulario";
import { Hoja } from "@/components/hoja";
import { Cabecera, Cargando, ErrorCarga, Vacio } from "@/components/pantalla";
import { api } from "@/lib/api";
import { useDatos, useEnvio } from "@/lib/hooks";
import type { Tienda } from "@/lib/tipos";

export default function PaginaTiendas() {
  const tiendas = useDatos<Tienda[]>("/api/tiendas");
  const [creando, setCreando] = useState(false);

  const botonAnadir = (
    <button type="button" className="boton" onClick={() => setCreando(true)}>
      Añadir tienda
    </button>
  );

  return (
    <>
      <Cabecera
        titulo="Tiendas"
        descripcion="Dónde compras. Sirve para comparar precios entre sitios."
        volverA={{ href: "/ajustes", texto: "Ajustes" }}
        accion={tiendas.datos?.length ? botonAnadir : undefined}
      />

      {tiendas.cargando && <Cargando />}
      {tiendas.error && <ErrorCarga mensaje={tiendas.error} alReintentar={tiendas.recargar} />}
      {tiendas.datos?.length === 0 && <Vacio texto="Aún no hay tiendas." accion={botonAnadir} />}
      {Boolean(tiendas.datos?.length) && (
        <ul className="grupo">
          {tiendas.datos?.map((tienda) => (
            <li key={tienda.id} className="fila font-semibold">
              {tienda.nombre}
            </li>
          ))}
        </ul>
      )}

      <Hoja abierta={creando} titulo="Nueva tienda" alCerrar={() => setCreando(false)}>
        <FormularioTienda
          alGuardar={() => {
            setCreando(false);
            tiendas.recargar();
          }}
          alCancelar={() => setCreando(false)}
        />
      </Hoja>
    </>
  );
}

function FormularioTienda({ alGuardar, alCancelar }: { alGuardar: () => void; alCancelar: () => void }) {
  const [nombre, setNombre] = useState("");
  const { enviando, error, errores, enviar } = useEnvio();

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    enviar(async () => {
      await api("/api/tiendas", "POST", { nombre });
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
          placeholder="Por ejemplo, Eroski Lekeitio"
          autoFocus
          aria-invalid={Boolean(errores.nombre)}
        />
      </Campo>
      <AvisoError mensaje={error} />
      <PieFormulario>
        <button type="button" className="boton boton-secundario" onClick={alCancelar}>
          Cancelar
        </button>
        <button type="submit" className="boton" disabled={enviando}>
          {enviando ? "Guardando…" : "Añadir tienda"}
        </button>
      </PieFormulario>
    </form>
  );
}
