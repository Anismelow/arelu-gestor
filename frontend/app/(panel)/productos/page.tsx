"use client";

import { useState, type FormEvent } from "react";

import { AvisoError, Campo, Opciones, PieFormulario } from "@/components/formulario";
import { Hoja } from "@/components/hoja";
import { IconoFlecha } from "@/components/iconos";
import { Cabecera, Cargando, ErrorCarga, Seccion, Vacio } from "@/components/pantalla";
import { api } from "@/lib/api";
import { NOMBRE_UNIDAD_VENTA } from "@/lib/formato";
import { useDatos, useEnvio } from "@/lib/hooks";
import type { Producto, UnidadVenta } from "@/lib/tipos";

export default function PaginaProductos() {
  const productos = useDatos<Producto[]>("/api/productos");
  const [creando, setCreando] = useState(false);
  const [editando, setEditando] = useState<Producto | null>(null);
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
              <li key={producto.id}>
                {/* Toda la fila se toca (como las compras): abre la hoja con lo que se puede hacer */}
                <button type="button" className="fila w-full text-left" onClick={() => setEditando(producto)}>
                  <span className="min-w-0">
                    <span className="block font-semibold">{producto.nombre}</span>
                    <span className="block text-[0.95rem] text-niebla">{NOMBRE_UNIDAD_VENTA[producto.unidadVenta]}</span>
                  </span>
                  <IconoFlecha className="size-5 shrink-0 text-niebla" />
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
              <li key={producto.id} className="fila">
                <span className="min-w-0 text-niebla">
                  <span className="block">{producto.nombre}</span>
                  <span className="block text-[0.95rem]">{NOMBRE_UNIDAD_VENTA[producto.unidadVenta]}</span>
                </span>
                <BotonVolverAUsar producto={producto} alTerminar={productos.recargar} />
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

      <Hoja abierta={editando !== null} titulo={editando?.nombre ?? "Producto"} alCerrar={() => setEditando(null)}>
        {editando && (
          <EditarProducto
            // key: si se abre otro producto, el formulario empieza con SU nombre
            key={editando.id}
            producto={editando}
            alGuardar={() => {
              setEditando(null);
              productos.recargar();
            }}
            alRetirar={() => {
              setEditando(null);
              setRetirando(editando);
            }}
            alCancelar={() => setEditando(null)}
          />
        )}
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

/**
 * Solo se cambia el NOMBRE (PATCH /api/productos/{id}). La unidad de venta no:
 * las recetas y los pedidos guardan "20" y es la unidad la que dice si son personas o unidades.
 */
function EditarProducto({
  producto,
  alGuardar,
  alRetirar,
  alCancelar,
}: {
  producto: Producto;
  alGuardar: () => void;
  alRetirar: () => void;
  alCancelar: () => void;
}) {
  const [nombre, setNombre] = useState(producto.nombre);
  const { enviando, error, errores, enviar } = useEnvio();

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    enviar(async () => {
      await api(`/api/productos/${producto.id}`, "PATCH", { nombre });
      alGuardar();
    });
  }

  return (
    <div className="space-y-7">
      <form onSubmit={guardar} className="space-y-5" noValidate>
        <Campo etiqueta="Nombre" error={errores.nombre}>
          <input
            className="entrada"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            aria-invalid={Boolean(errores.nombre)}
          />
        </Campo>
        <p className="text-[0.95rem] text-niebla">
          Se vende {producto.unidadVenta === "PERSONAS" ? "por personas" : "por unidades"}. Eso no se puede cambiar,
          porque tus recetas y pedidos ya lo usan: si está mal, retíralo y crea otro.
        </p>
        <AvisoError mensaje={error} />
        <PieFormulario>
          <button type="button" className="boton boton-secundario" onClick={alCancelar}>
            Cancelar
          </button>
          <button type="submit" className="boton" disabled={enviando || nombre.trim() === producto.nombre}>
            {enviando ? "Guardando…" : "Guardar nombre"}
          </button>
        </PieFormulario>
      </form>

      <div className="border-t border-linea pt-5">
        <p className="mb-3 text-[0.95rem] text-niebla">¿Ya no lo vendes? Deja de salir en la calculadora, pero se queda en los pedidos antiguos.</p>
        <button type="button" className="boton boton-secundario w-full text-frambuesa-oscura sm:w-auto" onClick={alRetirar}>
          Retirar producto
        </button>
      </div>
    </div>
  );
}

/** Volver a vender un producto retirado: es reversible, así que no hace falta confirmarlo. */
function BotonVolverAUsar({ producto, alTerminar }: { producto: Producto; alTerminar: () => void }) {
  const { enviando, error, enviar } = useEnvio();

  return (
    <span className="flex shrink-0 flex-col items-end">
      <button
        type="button"
        className="min-h-11 px-2 text-[0.95rem] font-semibold text-mora underline underline-offset-4"
        disabled={enviando}
        aria-label={`Volver a usar ${producto.nombre}`}
        onClick={() =>
          enviar(async () => {
            await api(`/api/productos/${producto.id}/activar`, "PATCH");
            alTerminar();
          })
        }
      >
        {enviando ? "Activando…" : "Volver a usarlo"}
      </button>
      {error && <span className="text-[0.85rem] text-frambuesa-oscura">{error}</span>}
    </span>
  );
}
