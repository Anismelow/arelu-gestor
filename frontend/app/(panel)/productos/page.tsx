"use client";

import { useState, type FormEvent } from "react";

import { AvisoError, Campo, Opciones, PieFormulario } from "@/components/formulario";
import { Hoja } from "@/components/hoja";
import { Cabecera, Cargando, ErrorCarga, Seccion, Vacio } from "@/components/pantalla";
import { api } from "@/lib/api";
import { NOMBRE_UNIDAD_VENTA } from "@/lib/formato";
import { useDatos, useEnvio } from "@/lib/hooks";
import type { Producto, UnidadVenta } from "@/lib/tipos";

export default function PaginaProductos() {
  const productos = useDatos<Producto[]>("/api/productos");
  const [creando, setCreando] = useState(false);
  const [retirando, setRetirando] = useState<Producto | null>(null);

  const activos = productos.datos?.filter((p) => p.activo) ?? [];
  const retirados = productos.datos?.filter((p) => !p.activo) ?? [];

  const botonAnadir = (
    <button type="button" className="boton" onClick={() => setCreando(true)}>
      Añadir producto
    </button>
  );

  return (
    <>
      <Cabecera
        titulo="Productos"
        descripcion="Lo que vendes: tartas, galletas, alfajores…"
        volverA={{ href: "/ajustes", texto: "Ajustes" }}
        accion={productos.datos?.length ? botonAnadir : undefined}
      />

      {productos.cargando && <Cargando />}
      {productos.error && <ErrorCarga mensaje={productos.error} alReintentar={productos.recargar} />}

      {productos.datos?.length === 0 && (
        <Vacio texto="Aún no hay productos. Añade lo primero que vendes." accion={botonAnadir} />
      )}

      {activos.length > 0 && (
        <Seccion titulo="A la venta">
          <ul className="grupo">
            {activos.map((producto) => (
              <li key={producto.id} className="fila">
                <div className="min-w-0">
                  <p className="font-semibold">{producto.nombre}</p>
                  <p className="text-[0.95rem] text-niebla">{NOMBRE_UNIDAD_VENTA[producto.unidadVenta]}</p>
                </div>
                <button
                  type="button"
                  className="min-h-11 shrink-0 px-2 text-[0.95rem] text-niebla underline underline-offset-4"
                  onClick={() => setRetirando(producto)}
                >
                  Retirar
                </button>
              </li>
            ))}
          </ul>
        </Seccion>
      )}

      {retirados.length > 0 && (
        <Seccion titulo="Retirados (siguen en los pedidos antiguos)">
          <ul className="grupo">
            {retirados.map((producto) => (
              <li key={producto.id} className="fila text-niebla">
                <span>{producto.nombre}</span>
                <span className="text-[0.95rem]">{NOMBRE_UNIDAD_VENTA[producto.unidadVenta]}</span>
              </li>
            ))}
          </ul>
        </Seccion>
      )}

      <Hoja abierta={creando} titulo="Nuevo producto" alCerrar={() => setCreando(false)}>
        <FormularioProducto
          alGuardar={() => {
            setCreando(false);
            productos.recargar();
          }}
          alCancelar={() => setCreando(false)}
        />
      </Hoja>

      <Hoja abierta={retirando !== null} titulo="¿Retirar este producto?" alCerrar={() => setRetirando(null)}>
        {retirando && (
          <ConfirmarRetirada
            producto={retirando}
            alRetirar={() => {
              setRetirando(null);
              productos.recargar();
            }}
            alCancelar={() => setRetirando(null)}
          />
        )}
      </Hoja>
    </>
  );
}

function FormularioProducto({ alGuardar, alCancelar }: { alGuardar: () => void; alCancelar: () => void }) {
  const [nombre, setNombre] = useState("");
  const [unidadVenta, setUnidadVenta] = useState<UnidadVenta | null>(null);
  const { enviando, error, errores, enviar } = useEnvio();

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    enviar(async () => {
      await api("/api/productos", "POST", { nombre, unidadVenta });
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
          placeholder="Por ejemplo, galletas New York"
          autoFocus
          aria-invalid={Boolean(errores.nombre)}
        />
      </Campo>
      <Opciones
        etiqueta="¿Cómo te lo piden?"
        opciones={[
          { valor: "PERSONAS", texto: "Por personas" },
          { valor: "UNIDADES", texto: "Por unidades" },
        ]}
        valor={unidadVenta}
        alCambiar={setUnidadVenta}
        error={errores.unidadVenta}
      />
      <p className="text-[0.95rem] text-niebla">
        Por personas: una tarta para 20. Por unidades: una docena de galletas.
      </p>
      <AvisoError mensaje={error} />
      <PieFormulario>
        <button type="button" className="boton boton-secundario" onClick={alCancelar}>
          Cancelar
        </button>
        <button type="submit" className="boton" disabled={enviando}>
          {enviando ? "Guardando…" : "Añadir producto"}
        </button>
      </PieFormulario>
    </form>
  );
}

function ConfirmarRetirada({
  producto,
  alRetirar,
  alCancelar,
}: {
  producto: Producto;
  alRetirar: () => void;
  alCancelar: () => void;
}) {
  const { enviando, error, enviar } = useEnvio();

  return (
    <div className="space-y-5">
      <p>
        <strong className="font-semibold">{producto.nombre}</strong> dejará de salir al crear pedidos nuevos. Los
        pedidos antiguos lo conservan.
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
              await api(`/api/productos/${producto.id}/desactivar`, "PATCH");
              alRetirar();
            })
          }
        >
          {enviando ? "Retirando…" : "Retirar producto"}
        </button>
      </PieFormulario>
    </div>
  );
}
