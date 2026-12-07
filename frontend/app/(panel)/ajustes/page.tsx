"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import { AvisoError, Campo, PieFormulario } from "@/components/formulario";
import { Hoja } from "@/components/hoja";
import { IconoFlecha } from "@/components/iconos";
import { Cabecera, Cargando, ErrorCarga, Seccion, Vacio } from "@/components/pantalla";
import { Precio } from "@/components/precio";
import { useSesion } from "@/components/sesion";
import { api } from "@/lib/api";
import { leerNumero } from "@/lib/formato";
import { useDatos, useEnvio } from "@/lib/hooks";
import type { ConceptoPorDefecto, Configuracion } from "@/lib/tipos";

export default function PaginaAjustes() {
  const { esAdmin, usuario, cerrarSesion } = useSesion();
  const configuracion = useDatos<Configuracion>("/api/configuracion");

  return (
    <>
      <Cabecera titulo="Ajustes" descripcion="Lo que usa la calculadora para ponerle precio a cada pedido." />

      <Seccion titulo="Precio de tu trabajo">
        {configuracion.cargando && <Cargando />}
        {configuracion.error && <ErrorCarga mensaje={configuracion.error} alReintentar={configuracion.recargar} />}
        {/* El formulario se monta cuando ya hay datos: así empieza con los valores guardados */}
        {configuracion.datos && <FormularioConfiguracion inicial={configuracion.datos} />}
      </Seccion>

      <ConceptosPorDefecto />

      <Seccion titulo="Más">
        <ul className="grupo">
          <li>
            <Link href="/productos" className="fila">
              <span className="font-semibold">Productos</span>
              <IconoFlecha className="size-5 text-niebla" />
            </Link>
          </li>
          <li>
            <Link href="/recetas" className="fila">
              <span className="font-semibold">Recetas</span>
              <IconoFlecha className="size-5 text-niebla" />
            </Link>
          </li>
          <li>
            <Link href="/ajustes/tiendas" className="fila">
              <span className="font-semibold">Tiendas</span>
              <IconoFlecha className="size-5 text-niebla" />
            </Link>
          </li>
          {esAdmin && (
            <li>
              <Link href="/ajustes/usuarios" className="fila">
                <span className="font-semibold">Usuarios</span>
                <IconoFlecha className="size-5 text-niebla" />
              </Link>
            </li>
          )}
          <li>
            <button type="button" className="fila" onClick={cerrarSesion}>
              <span className="font-semibold text-frambuesa-oscura">Cerrar sesión</span>
              <span className="text-niebla">{usuario}</span>
            </button>
          </li>
        </ul>
      </Seccion>
    </>
  );
}

function FormularioConfiguracion({ inicial }: { inicial: Configuracion }) {
  const [precioHora, setPrecioHora] = useState(inicial.precioHora.toFixed(2).replace(".", ","));
  const [margen, setMargen] = useState(String(inicial.margenPorcentaje).replace(".", ","));
  const [guardado, setGuardado] = useState(false);
  const { enviando, error, errores, enviar } = useEnvio();

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setGuardado(false);
    enviar(async () => {
      await api("/api/configuracion", "PUT", {
        precioHora: leerNumero(precioHora),
        margenPorcentaje: leerNumero(margen),
      });
      setGuardado(true);
    });
  }

  return (
    <form onSubmit={guardar} className="grupo space-y-5 p-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <Campo etiqueta="Precio por hora (€)" error={errores.precioHora}>
          <input
            className="entrada"
            inputMode="decimal"
            value={precioHora}
            onChange={(e) => {
              setPrecioHora(e.target.value);
              setGuardado(false);
            }}
            aria-invalid={Boolean(errores.precioHora)}
          />
        </Campo>
        <Campo etiqueta="Margen de beneficio (%)" error={errores.margenPorcentaje} ayuda="Se suma al coste total">
          <input
            className="entrada"
            inputMode="decimal"
            value={margen}
            onChange={(e) => {
              setMargen(e.target.value);
              setGuardado(false);
            }}
            aria-invalid={Boolean(errores.margenPorcentaje)}
          />
        </Campo>
      </div>
      <AvisoError mensaje={error} />
      {guardado && (
        <p role="status" className="aviso-ok">
          Cambios guardados. Los pedidos nuevos usarán estos valores.
        </p>
      )}
      <PieFormulario>
        <button type="submit" className="boton" disabled={enviando}>
          {enviando ? "Guardando…" : "Guardar cambios"}
        </button>
      </PieFormulario>
    </form>
  );
}

function ConceptosPorDefecto() {
  const conceptos = useDatos<ConceptoPorDefecto[]>("/api/conceptos-por-defecto");
  const [creando, setCreando] = useState(false);
  const [editando, setEditando] = useState<ConceptoPorDefecto | null>(null);

  function alTerminar() {
    setCreando(false);
    setEditando(null);
    conceptos.recargar();
  }

  const botonAnadir = (
    <button type="button" className="boton boton-secundario mt-3 w-full sm:w-auto" onClick={() => setCreando(true)}>
      Añadir concepto
    </button>
  );

  return (
    <Seccion titulo="Se suma a cada presupuesto">
      <p className="-mt-1 mb-3 text-niebla">Base de cartón, luz, agua… Al presupuestar podrás quitarlos o cambiar su importe.</p>
      {conceptos.cargando && <Cargando />}
      {conceptos.error && <ErrorCarga mensaje={conceptos.error} alReintentar={conceptos.recargar} />}
      {conceptos.datos?.length === 0 && <Vacio texto="Todavía no hay ninguno." accion={botonAnadir} />}
      {Boolean(conceptos.datos?.length) && (
        <>
          <ul className="grupo">
            {conceptos.datos?.map((concepto) => (
              <li key={concepto.id}>
                <button type="button" className="fila" onClick={() => setEditando(concepto)}>
                  <span className="font-semibold">{concepto.nombre}</span>
                  <Precio valor={concepto.importe} tamano="sm" />
                </button>
              </li>
            ))}
          </ul>
          {botonAnadir}
        </>
      )}

      <Hoja abierta={creando} titulo="Nuevo concepto" alCerrar={() => setCreando(false)}>
        <FormularioConcepto alTerminar={alTerminar} alCancelar={() => setCreando(false)} />
      </Hoja>
      <Hoja abierta={editando !== null} titulo="Cambiar concepto" alCerrar={() => setEditando(null)}>
        {editando && <FormularioConcepto concepto={editando} alTerminar={alTerminar} alCancelar={() => setEditando(null)} />}
      </Hoja>
    </Seccion>
  );
}

/** Sirve para crear (sin concepto) y para cambiar o borrar (con concepto). */
function FormularioConcepto({
  concepto,
  alTerminar,
  alCancelar,
}: {
  concepto?: ConceptoPorDefecto;
  alTerminar: () => void;
  alCancelar: () => void;
}) {
  const [nombre, setNombre] = useState(concepto?.nombre ?? "");
  const [importe, setImporte] = useState(concepto ? concepto.importe.toFixed(2).replace(".", ",") : "");
  const { enviando, error, errores, enviar } = useEnvio();

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const cuerpo = { nombre, importe: leerNumero(importe) };
    enviar(async () => {
      if (concepto) {
        await api(`/api/conceptos-por-defecto/${concepto.id}`, "PUT", cuerpo);
      } else {
        await api("/api/conceptos-por-defecto", "POST", cuerpo);
      }
      alTerminar();
    });
  }

  function borrar() {
    if (!concepto) return;
    enviar(async () => {
      await api(`/api/conceptos-por-defecto/${concepto.id}`, "DELETE");
      alTerminar();
    });
  }

  return (
    <form onSubmit={guardar} className="space-y-5" noValidate>
      <Campo etiqueta="Nombre" error={errores.nombre}>
        <input
          className="entrada"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Por ejemplo, base de cartón"
          autoFocus
          aria-invalid={Boolean(errores.nombre)}
        />
      </Campo>
      <Campo etiqueta="Importe (€)" error={errores.importe}>
        <input
          className="entrada"
          inputMode="decimal"
          value={importe}
          onChange={(e) => setImporte(e.target.value)}
          placeholder="Por ejemplo, 1,50"
          aria-invalid={Boolean(errores.importe)}
        />
      </Campo>
      <AvisoError mensaje={error} />
      <PieFormulario>
        {concepto && (
          <button type="button" className="boton boton-secundario text-frambuesa-oscura sm:mr-auto" onClick={borrar} disabled={enviando}>
            Borrar concepto
          </button>
        )}
        <button type="button" className="boton boton-secundario" onClick={alCancelar}>
          Cancelar
        </button>
        <button type="submit" className="boton" disabled={enviando}>
          {enviando ? "Guardando…" : concepto ? "Guardar cambios" : "Añadir concepto"}
        </button>
      </PieFormulario>
    </form>
  );
}
