"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";

import { EtiquetaEstado } from "@/components/estado-pedido";
import { AvisoError, Campo, PieFormulario } from "@/components/formulario";
import { Hoja } from "@/components/hoja";
import { Cabecera, Cargando, ErrorCarga, Seccion } from "@/components/pantalla";
import { api } from "@/lib/api";
import {
  cuandoEs,
  describirCantidad,
  dineroATexto,
  formatearEuros,
  formatearFechaLarga,
  leerNumero,
  numeroATexto,
} from "@/lib/formato";
import { useDatos, useEnvio } from "@/lib/hooks";
import type { Pedido } from "@/lib/tipos";

export default function PaginaPedido() {
  const { id } = useParams<{ id: string }>();
  const recienCreado = useSearchParams().get("creado") === "1";
  const pedido = useDatos<Pedido>(`/api/pedidos/${id}`);
  const [hoja, setHoja] = useState<"editar" | "cancelar" | null>(null);
  const [aviso, setAviso] = useState<string | null>(recienCreado ? "Pedido creado. Lo tienes en Pedidos, en pendientes." : null);
  const { enviando, error, enviar } = useEnvio();

  if (pedido.cargando) return <Cargando />;
  if (pedido.error || !pedido.datos) {
    return <ErrorCarga mensaje={pedido.error ?? "No se ha encontrado el pedido."} alReintentar={pedido.recargar} />;
  }

  const p = pedido.datos;

  function cambiarEstado(accion: "entregar" | "cancelar", texto: string) {
    enviar(async () => {
      await api(`/api/pedidos/${p.id}/${accion}`, "PATCH");
      setHoja(null);
      setAviso(texto);
      pedido.recargar();
    });
  }

  return (
    <>
      <Cabecera
        titulo={p.clienteNombre}
        descripcion={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <EtiquetaEstado estado={p.estado} />
            <span>
              Entrega el {formatearFechaLarga(p.fechaEntrega)}
              {p.estado === "PENDIENTE" && ` (${cuandoEs(p.fechaEntrega).toLowerCase()})`}
            </span>
          </span>
        }
        volverA={{ href: "/", texto: "Pedidos" }}
        accion={
          p.estado !== "CANCELADO" && (
            <button type="button" className="boton boton-secundario" onClick={() => setHoja("editar")}>
              Cambiar datos
            </button>
          )
        }
      />

      {aviso && (
        <p role="status" className="aviso-ok mb-7">
          {aviso}
        </p>
      )}

      <Seccion titulo="Qué lleva">
        <ul className="grupo">
          {p.productos.map((producto, i) => {
            const detalles = [
              { texto: producto.unidadVenta === "PERSONAS" ? "Bizcocho" : "Sabor", valor: producto.saborBizcocho },
              { texto: "Relleno", valor: producto.relleno },
              { texto: "Decoración", valor: producto.decoracion },
            ].filter((d) => d.valor);
            return (
              <li key={i} className="px-4 py-3">
                <p className="font-semibold">{describirCantidad(producto.nombre, producto.cantidad, producto.unidadVenta)}</p>
                {detalles.length > 0 ? (
                  <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 text-[0.95rem]">
                    {detalles.map((d) => (
                      <div key={d.texto} className="contents">
                        <dt className="text-niebla">{d.texto}</dt>
                        <dd>{d.valor}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className="text-[0.95rem] text-niebla">Sin detalles</p>
                )}
              </li>
            );
          })}
        </ul>
      </Seccion>

      <Seccion titulo="Entrega y cliente">
        <dl className="grupo">
          <Fila texto="Lugar" valor={p.lugarEntrega ?? "Sin indicar"} />
          <Fila
            texto="Teléfono"
            valor={
              p.clienteTelefono ? (
                <a href={`tel:${p.clienteTelefono.replace(/\s/g, "")}`} className="font-semibold underline underline-offset-4">
                  {p.clienteTelefono}
                </a>
              ) : (
                "Sin indicar"
              )
            }
          />
          {p.notas && <Fila texto="Notas" valor={p.notas} />}
        </dl>
      </Seccion>

      <Seccion titulo="Dinero">
        <dl className="grupo">
          <Fila
            texto="Precio acordado"
            detalle={p.precioFinal !== p.precioSugerido ? `La calculadora sugería ${formatearEuros(p.precioSugerido)}` : undefined}
            valor={formatearEuros(p.precioFinal)}
            destacada
          />
          <Fila texto="Anticipo" valor={p.anticipo !== null ? formatearEuros(p.anticipo) : "Sin anticipo"} />
          {p.estado === "PENDIENTE" && <Fila texto="Falta por cobrar" valor={formatearEuros(p.pendienteDeCobro)} destacada />}
          <Fila
            texto="Lo que te costó"
            detalle={`Ingredientes ${formatearEuros(p.totalIngredientes)}, gastos ${formatearEuros(p.totalConceptos)}, ${numeroATexto(p.horas)} h de trabajo ${formatearEuros(p.manoDeObra)}`}
            valor={formatearEuros(p.costeTotal)}
          />
          <Fila
            texto="Lo que ganas"
            valor={<span className={p.beneficio < 0 ? "text-frambuesa-oscura" : ""}>{formatearEuros(p.beneficio)}</span>}
            destacada
          />
        </dl>
        <p className="mt-2 text-[0.95rem] text-niebla">
          Los costes son los del día en que se creó el pedido: no cambian aunque después suban los precios.
        </p>
      </Seccion>

      {p.estado === "PENDIENTE" && (
        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            className="boton"
            disabled={enviando}
            onClick={() => cambiarEstado("entregar", "Pedido entregado. Ya cuenta como venta.")}
          >
            Marcar como entregado
          </button>
          <button type="button" className="boton boton-secundario text-frambuesa-oscura" onClick={() => setHoja("cancelar")}>
            Cancelar pedido
          </button>
        </div>
      )}
      {hoja === null && <AvisoError mensaje={error} />}

      <Hoja abierta={hoja === "editar"} titulo="Cambiar datos del pedido" alCerrar={() => setHoja(null)}>
        <FormularioDatosPedido
          pedido={p}
          alCancelar={() => setHoja(null)}
          alGuardar={() => {
            setHoja(null);
            setAviso("Cambios guardados.");
            pedido.recargar();
          }}
        />
      </Hoja>

      <Hoja abierta={hoja === "cancelar"} titulo="¿Cancelar el pedido?" alCerrar={() => setHoja(null)}>
        <div className="space-y-5">
          <p>
            El pedido de {p.clienteNombre} quedará como cancelado. No se borra: así queda constancia de las
            cancelaciones.
          </p>
          <AvisoError mensaje={error} />
          <PieFormulario>
            <button type="button" className="boton boton-secundario" onClick={() => setHoja(null)}>
              No, volver
            </button>
            <button
              type="button"
              className="boton boton-peligro"
              disabled={enviando}
              onClick={() => cambiarEstado("cancelar", "Pedido cancelado.")}
            >
              {enviando ? "Cancelando…" : "Sí, cancelar pedido"}
            </button>
          </PieFormulario>
        </div>
      </Hoja>
    </>
  );
}

function Fila({
  texto,
  detalle,
  valor,
  destacada = false,
}: {
  texto: string;
  detalle?: string;
  valor: React.ReactNode;
  destacada?: boolean;
}) {
  return (
    <div className={`fila border-b border-linea last:border-b-0 ${destacada ? "bg-azucar" : ""}`}>
      <dt className="min-w-0">
        <span className={destacada ? "font-semibold" : ""}>{texto}</span>
        {detalle && <span className="block text-[0.95rem] text-niebla">{detalle}</span>}
      </dt>
      <dd className={`text-right tabular-nums ${destacada ? "font-semibold" : ""}`}>{valor}</dd>
    </div>
  );
}

/** Lo que se puede corregir: cliente, entrega y precio. Los costes no: son la foto de ese día. */
function FormularioDatosPedido({
  pedido,
  alCancelar,
  alGuardar,
}: {
  pedido: Pedido;
  alCancelar: () => void;
  alGuardar: () => void;
}) {
  const [cliente, setCliente] = useState(pedido.clienteNombre);
  const [telefono, setTelefono] = useState(pedido.clienteTelefono ?? "");
  const [fecha, setFecha] = useState(pedido.fechaEntrega);
  const [lugar, setLugar] = useState(pedido.lugarEntrega ?? "");
  const [precioFinal, setPrecioFinal] = useState(dineroATexto(pedido.precioFinal));
  const [anticipo, setAnticipo] = useState(pedido.anticipo !== null ? dineroATexto(pedido.anticipo) : "");
  const [notas, setNotas] = useState(pedido.notas ?? "");
  const { enviando, error, errores, enviar } = useEnvio();

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    enviar(async () => {
      await api(`/api/pedidos/${pedido.id}`, "PUT", {
        clienteNombre: cliente,
        clienteTelefono: telefono,
        fechaEntrega: fecha || null,
        lugarEntrega: lugar,
        notas,
        precioFinal: leerNumero(precioFinal),
        anticipo: leerNumero(anticipo),
      });
      alGuardar();
    });
  }

  return (
    <form onSubmit={guardar} className="space-y-5" noValidate>
      <Campo etiqueta="Cliente" error={errores.clienteNombre}>
        <input className="entrada" value={cliente} onChange={(e) => setCliente(e.target.value)} aria-invalid={Boolean(errores.clienteNombre)} />
      </Campo>
      <Campo etiqueta="Teléfono (opcional)" error={errores.clienteTelefono}>
        <input className="entrada" type="tel" inputMode="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
      </Campo>
      <div className="grid gap-5 sm:grid-cols-2">
        <Campo etiqueta="Fecha de entrega" error={errores.fechaEntrega}>
          <input className="entrada" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} aria-invalid={Boolean(errores.fechaEntrega)} />
        </Campo>
        <Campo etiqueta="Lugar (opcional)" error={errores.lugarEntrega}>
          <input className="entrada" value={lugar} onChange={(e) => setLugar(e.target.value)} />
        </Campo>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Campo
          etiqueta="Precio final (€)"
          ayuda={`La calculadora sugería ${formatearEuros(pedido.precioSugerido)}.`}
          error={errores.precioFinal}
        >
          <input className="entrada" inputMode="decimal" value={precioFinal} onChange={(e) => setPrecioFinal(e.target.value)} aria-invalid={Boolean(errores.precioFinal)} />
        </Campo>
        <Campo etiqueta="Anticipo (€)" ayuda="Vacío si no hay." error={errores.anticipo}>
          <input className="entrada" inputMode="decimal" value={anticipo} onChange={(e) => setAnticipo(e.target.value)} placeholder="0,00" aria-invalid={Boolean(errores.anticipo)} />
        </Campo>
      </div>
      <Campo etiqueta="Notas (opcional)" error={errores.notas}>
        <textarea className="entrada min-h-24 py-3" value={notas} onChange={(e) => setNotas(e.target.value)} />
      </Campo>
      <AvisoError mensaje={error} />
      <PieFormulario>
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
