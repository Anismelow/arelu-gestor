"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { AvisoError, Campo, Opciones, PieFormulario } from "@/components/formulario";
import { Hoja } from "@/components/hoja";
import { Cabecera, Cargando, ErrorCarga, Seccion, Vacio } from "@/components/pantalla";
import { Precio } from "@/components/precio";
import { api } from "@/lib/api";
import { formatearCantidad, formatearEuros, formatearFecha, NOMBRE_TIPO_MEDIDA, NOMBRE_UNIDAD, precioLegible } from "@/lib/formato";
import { useDatos, useEnvio } from "@/lib/hooks";
import type { Compra, Ingrediente, TipoMedida } from "@/lib/tipos";

export default function PaginaIngrediente() {
  const { id } = useParams<{ id: string }>();
  const ingrediente = useDatos<Ingrediente>(`/api/ingredientes/${id}`);
  const compras = useDatos<Compra[]>(`/api/ingredientes/${id}/compras`);
  const [elegida, setElegida] = useState<Compra | null>(null);
  const [editando, setEditando] = useState(false);
  const router = useRouter();

  if (ingrediente.cargando) {
    return <Cargando />;
  }
  if (ingrediente.error || !ingrediente.datos) {
    return <ErrorCarga mensaje={ingrediente.error ?? "No se ha encontrado el ingrediente."} alReintentar={ingrediente.recargar} />;
  }

  const { nombre, tipoMedida, activo } = ingrediente.datos;
  // El backend las devuelve de la más reciente a la más antigua
  const ultima = compras.datos?.[0];
  const registrar = (
    <Link href={`/compras/nueva?ingrediente=${id}`} className="boton boton-acento">
      Registrar compra
    </Link>
  );

  return (
    <>
      <Cabecera
        titulo={nombre}
        descripcion={NOMBRE_TIPO_MEDIDA[tipoMedida]}
        volverA={{ href: "/ingredientes", texto: "Ingredientes" }}
        accion={
          <div className="flex gap-3">
            <button type="button" className="boton boton-secundario" onClick={() => setEditando(true)}>
              Cambiar
            </button>
            {activo && Boolean(compras.datos?.length) && registrar}
          </div>
        }
      />

      {!activo && <AvisoRetirado id={ingrediente.datos.id} alReactivar={ingrediente.recargar} />}

      {ultima && (
        <Seccion titulo={`Precio en tu última compra (${formatearFecha(ultima.fecha)})`}>
          <div className="grupo p-5">
            <Precio {...precioLegible(ultima.precioPorUnidadBase, tipoMedida)} tamano="lg" />
          </div>
        </Seccion>
      )}

      <Seccion titulo="Compras">
        {compras.cargando && <Cargando />}
        {compras.error && <ErrorCarga mensaje={compras.error} alReintentar={compras.recargar} />}
        {compras.datos?.length === 0 && (
          <Vacio texto={`Todavía no has apuntado ninguna compra de ${nombre}.`} accion={activo ? registrar : undefined} />
        )}
        {Boolean(compras.datos?.length) && (
          <ul className="grupo">
            {compras.datos?.map((compra) => (
              <li key={compra.id}>
                {/* Toca la compra para ver sus datos o borrarla: las filas quedan limpias */}
                <button type="button" className="fila" onClick={() => setElegida(compra)}>
                  <span className="min-w-0">
                    <span className="block font-semibold">
                      {formatearCantidad(compra.cantidad)} {NOMBRE_UNIDAD[compra.unidad]} por {formatearEuros(compra.precioTotal)}
                    </span>
                    <span className="block text-[0.95rem] text-niebla">
                      {formatearFecha(compra.fecha)}
                      {compra.tienda && `, en ${compra.tienda}`}
                    </span>
                  </span>
                  <Precio {...precioLegible(compra.precioPorUnidadBase, tipoMedida)} tamano="sm" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Seccion>

      <Hoja abierta={elegida !== null} titulo={`Compra del ${elegida ? formatearFecha(elegida.fecha) : ""}`} alCerrar={() => setElegida(null)}>
        {elegida && (
          <DetalleCompra
            compra={elegida}
            tipoMedida={tipoMedida}
            alBorrar={() => {
              setElegida(null);
              compras.recargar();
            }}
            alCerrar={() => setElegida(null)}
          />
        )}
      </Hoja>

      <Hoja abierta={editando} titulo="Cambiar ingrediente" alCerrar={() => setEditando(false)}>
        <FormularioEditarIngrediente
          ingrediente={ingrediente.datos}
          tieneCompras={Boolean(compras.datos?.length)}
          alGuardar={() => {
            setEditando(false);
            ingrediente.recargar();
            compras.recargar();
          }}
          alBorrar={() => router.replace("/ingredientes")}
          alCancelar={() => setEditando(false)}
        />
      </Hoja>
    </>
  );
}

/** Un ingrediente retirado no sale al registrar compras; aquí se puede volver a usar. */
function AvisoRetirado({ id, alReactivar }: { id: number; alReactivar: () => void }) {
  const { enviando, error, enviar } = useEnvio();
  return (
    <div className="mb-9 space-y-3">
      <div className="grupo flex flex-wrap items-center justify-between gap-3 p-4">
        <p className="text-niebla">Está retirado: no sale al registrar compras. Su historial se conserva.</p>
        <button
          type="button"
          className="boton boton-secundario"
          disabled={enviando}
          onClick={() =>
            enviar(async () => {
              await api(`/api/ingredientes/${id}/activar`, "PATCH");
              alReactivar();
            })
          }
        >
          {enviando ? "Guardando…" : "Volver a usarlo"}
        </button>
      </div>
      <AvisoError mensaje={error} />
    </div>
  );
}

/**
 * Tres casos distintos, tres acciones distintas:
 * - Está mal escrito → se CAMBIA (el nombre se corrige en todo el historial).
 * - Se creó por error y no tiene compras → se BORRA.
 * - Ya no se usa pero tiene compras → se RETIRA (se conserva el historial de precios).
 * Las reglas las decide el backend; aquí solo se ofrece lo que tiene sentido.
 */
function FormularioEditarIngrediente({
  ingrediente,
  tieneCompras,
  alGuardar,
  alBorrar,
  alCancelar,
}: {
  ingrediente: Ingrediente;
  tieneCompras: boolean;
  alGuardar: () => void;
  alBorrar: () => void;
  alCancelar: () => void;
}) {
  const [nombre, setNombre] = useState(ingrediente.nombre);
  const [tipoMedida, setTipoMedida] = useState<TipoMedida | null>(ingrediente.tipoMedida);
  const [confirmando, setConfirmando] = useState(false);
  const { enviando, error, errores, enviar } = useEnvio();

  // Sin compras se puede borrar; con compras, solo retirar (si no lo está ya)
  const accion = !tieneCompras ? "borrar" : ingrediente.activo ? "retirar" : null;

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    enviar(async () => {
      await api(`/api/ingredientes/${ingrediente.id}`, "PUT", { nombre, tipoMedida });
      alGuardar();
    });
  }

  function ejecutarAccion() {
    enviar(async () => {
      if (accion === "borrar") {
        await api(`/api/ingredientes/${ingrediente.id}`, "DELETE");
        alBorrar();
      } else {
        await api(`/api/ingredientes/${ingrediente.id}/desactivar`, "PATCH");
        alGuardar();
      }
    });
  }

  return (
    <form onSubmit={guardar} className="space-y-5" noValidate>
      <Campo etiqueta="Nombre" error={errores.nombre} ayuda="Si lo corriges, se corrige también en sus compras.">
        <input
          className="entrada"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          autoFocus
          aria-invalid={Boolean(errores.nombre)}
        />
      </Campo>

      {tieneCompras ? (
        <div>
          <p className="mb-1.5 font-semibold">¿Cómo lo compras?</p>
          <p className="text-niebla">
            {NOMBRE_TIPO_MEDIDA[ingrediente.tipoMedida]}. No se puede cambiar porque ya tiene compras apuntadas en esa medida.
          </p>
        </div>
      ) : (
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
      )}

      {confirmando && (
        <p className="aviso-error">
          {accion === "borrar"
            ? `Vas a borrar ${ingrediente.nombre}. No tiene compras, así que no se pierde nada. No se puede deshacer.`
            : `${ingrediente.nombre} dejará de salir al registrar compras. Su historial de precios se conserva y podrás volver a usarlo.`}
        </p>
      )}
      <AvisoError mensaje={error} />

      <PieFormulario>
        {accion &&
          (confirmando ? (
            <button type="button" className="boton boton-peligro sm:mr-auto" onClick={ejecutarAccion} disabled={enviando}>
              {accion === "borrar" ? "Sí, borrar ingrediente" : "Sí, retirar ingrediente"}
            </button>
          ) : (
            <button
              type="button"
              className="boton boton-secundario text-frambuesa-oscura sm:mr-auto"
              onClick={() => setConfirmando(true)}
            >
              {accion === "borrar" ? "Borrar ingrediente" : "Retirar ingrediente"}
            </button>
          ))}
        <button type="button" className="boton boton-secundario" onClick={alCancelar}>
          Cancelar
        </button>
        <button type="submit" className="boton" disabled={enviando}>
          {enviando ? "Guardando…" : "Guardar cambios"}
        </button>
      </PieFormulario>
    </form>
  );
}

function DetalleCompra({
  compra,
  tipoMedida,
  alBorrar,
  alCerrar,
}: {
  compra: Compra;
  tipoMedida: TipoMedida;
  alBorrar: () => void;
  alCerrar: () => void;
}) {
  const { enviando, error, enviar } = useEnvio();
  const [confirmando, setConfirmando] = useState(false);

  return (
    <div className="space-y-5">
      <dl className="grupo">
        <div className="fila">
          <dt className="text-niebla">Cantidad</dt>
          <dd className="font-semibold">
            {formatearCantidad(compra.cantidad)} {NOMBRE_UNIDAD[compra.unidad]}
          </dd>
        </div>
        <div className="fila border-t border-linea">
          <dt className="text-niebla">Pagaste</dt>
          <dd className="font-semibold">{formatearEuros(compra.precioTotal)}</dd>
        </div>
        <div className="fila border-t border-linea">
          <dt className="text-niebla">Tienda</dt>
          <dd className="font-semibold">{compra.tienda ?? "Sin tienda"}</dd>
        </div>
        <div className="fila border-t border-linea">
          <dt className="text-niebla">Te salió a</dt>
          <dd>
            <Precio {...precioLegible(compra.precioPorUnidadBase, tipoMedida)} tamano="sm" />
          </dd>
        </div>
      </dl>

      {confirmando && (
        <p className="aviso-error">
          Si la borras, su precio dejará de contar para los presupuestos. No se puede deshacer.
        </p>
      )}
      <AvisoError mensaje={error} />

      <PieFormulario>
        <button type="button" className="boton boton-secundario" onClick={alCerrar}>
          Cerrar
        </button>
        {confirmando ? (
          <button
            type="button"
            className="boton boton-peligro"
            disabled={enviando}
            onClick={() =>
              enviar(async () => {
                await api(`/api/compras/${compra.id}`, "DELETE");
                alBorrar();
              })
            }
          >
            {enviando ? "Borrando…" : "Sí, borrar compra"}
          </button>
        ) : (
          <button type="button" className="boton boton-secundario text-frambuesa-oscura" onClick={() => setConfirmando(true)}>
            Borrar compra
          </button>
        )}
      </PieFormulario>
    </div>
  );
}
