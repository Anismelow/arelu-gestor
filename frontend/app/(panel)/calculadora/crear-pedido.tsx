"use client";

import { useState, type FormEvent } from "react";

import { AvisoError, Campo, PieFormulario } from "@/components/formulario";
import { api } from "@/lib/api";
import { describirCantidad, dineroATexto, formatearEuros, leerNumero } from "@/lib/formato";
import { useEnvio } from "@/lib/hooks";
import type { Pedido, UnidadVenta } from "@/lib/tipos";

export type ProductoDelPedido = {
  clave: number;
  nombre: string;
  unidadVenta: UnidadVenta;
  cantidad: number | null;
};

type Detalle = { saborBizcocho: string; relleno: string; decoracion: string };
const DETALLE_VACIO: Detalle = { saborBizcocho: "", relleno: "", decoracion: "" };

/**
 * El cliente ha dicho que sí: se apuntan sus datos y lo que pide de cada producto.
 * Se manda el MISMO presupuesto que se ve arriba; el servidor lo vuelve a calcular y lo congela.
 */
export function FormularioCrearPedido({
  productos,
  presupuesto,
  precioSugerido,
  alCancelar,
  alCrear,
}: {
  productos: ProductoDelPedido[];
  /** La petición de la calculadora, en texto JSON. */
  presupuesto: string;
  precioSugerido: number;
  alCancelar: () => void;
  alCrear: (pedido: Pedido) => void;
}) {
  const [cliente, setCliente] = useState("");
  const [telefono, setTelefono] = useState("");
  const [fecha, setFecha] = useState("");
  const [lugar, setLugar] = useState("");
  const [detalles, setDetalles] = useState<Record<number, Detalle>>({});
  const [precioFinal, setPrecioFinal] = useState(() => dineroATexto(precioSugerido));
  const [anticipo, setAnticipo] = useState("");
  const [notas, setNotas] = useState("");
  const { enviando, error, errores, enviar } = useEnvio();

  const sinCantidad = productos.filter((p) => p.cantidad === null).map((p) => p.nombre);

  function cambiarDetalle(clave: number, cambios: Partial<Detalle>) {
    setDetalles((actuales) => ({ ...actuales, [clave]: { ...(actuales[clave] ?? DETALLE_VACIO), ...cambios } }));
  }

  function crear(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const cuerpo = {
      clienteNombre: cliente,
      clienteTelefono: telefono,
      fechaEntrega: fecha || null,
      lugarEntrega: lugar,
      notas,
      precioFinal: leerNumero(precioFinal), // vacío → null → el servidor pone el sugerido
      anticipo: leerNumero(anticipo),
      presupuesto: JSON.parse(presupuesto),
      // En el mismo orden que los productos del presupuesto: detalles[0] es del primero
      detalles: productos.map((p) => detalles[p.clave] ?? DETALLE_VACIO),
    };
    enviar(async () => {
      alCrear(await api<Pedido>("/api/pedidos", "POST", cuerpo));
    });
  }

  return (
    <form onSubmit={crear} className="space-y-7" noValidate>
      {sinCantidad.length > 0 && (
        <p className="aviso-error">
          Antes de crear el pedido, indica arriba para cuántas personas o unidades es: {sinCantidad.join(", ")}.
        </p>
      )}

      <fieldset className="space-y-5">
        <legend className="subtitulo-seccion">Cliente</legend>
        <Campo etiqueta="Nombre" error={errores.clienteNombre}>
          <input
            className="entrada"
            value={cliente}
            onChange={(e) => setCliente(e.target.value)}
            autoComplete="off"
            aria-invalid={Boolean(errores.clienteNombre)}
          />
        </Campo>
        <Campo etiqueta="Teléfono (opcional)" error={errores.clienteTelefono}>
          <input
            className="entrada"
            type="tel"
            inputMode="tel"
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
            aria-invalid={Boolean(errores.clienteTelefono)}
          />
        </Campo>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="subtitulo-seccion">Entrega</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo etiqueta="Fecha" error={errores.fechaEntrega}>
            <input
              className="entrada"
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              aria-invalid={Boolean(errores.fechaEntrega)}
            />
          </Campo>
          <Campo etiqueta="Lugar (opcional)" error={errores.lugarEntrega}>
            <input
              className="entrada"
              value={lugar}
              onChange={(e) => setLugar(e.target.value)}
              placeholder="Por ejemplo, Lekeitio"
              aria-invalid={Boolean(errores.lugarEntrega)}
            />
          </Campo>
        </div>
      </fieldset>

      {productos.map((producto) => {
        const detalle = detalles[producto.clave] ?? DETALLE_VACIO;
        return (
          <fieldset key={producto.clave} className="space-y-4">
            {/* El producto se destaca más que "Cliente" o "Entrega": es lo que se va a hacer */}
            <legend className="mb-1 w-full border-t border-linea pt-5 text-lg font-semibold">
              {producto.cantidad !== null ? describirCantidad(producto.nombre, producto.cantidad, producto.unidadVenta) : producto.nombre}
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo etiqueta={producto.unidadVenta === "PERSONAS" ? "Sabor del bizcocho" : "Sabor"}>
                <input
                  className="entrada"
                  value={detalle.saborBizcocho}
                  onChange={(e) => cambiarDetalle(producto.clave, { saborBizcocho: e.target.value })}
                  placeholder="Opcional"
                />
              </Campo>
              <Campo etiqueta="Relleno">
                <input
                  className="entrada"
                  value={detalle.relleno}
                  onChange={(e) => cambiarDetalle(producto.clave, { relleno: e.target.value })}
                  placeholder="Opcional"
                />
              </Campo>
            </div>
            <Campo etiqueta="Decoración">
              <input
                className="entrada"
                value={detalle.decoracion}
                onChange={(e) => cambiarDetalle(producto.clave, { decoracion: e.target.value })}
                placeholder="Opcional. Ej.: topper, flores…"
              />
            </Campo>
          </fieldset>
        );
      })}

      <fieldset className="space-y-5">
        <legend className="subtitulo-seccion">Precio</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo
            etiqueta="Precio final (€)"
            ayuda={`Sugerido: ${formatearEuros(precioSugerido)}. Pon lo que acordaste con el cliente.`}
            error={errores.precioFinal}
          >
            <input
              className="entrada"
              inputMode="decimal"
              value={precioFinal}
              onChange={(e) => setPrecioFinal(e.target.value)}
              aria-invalid={Boolean(errores.precioFinal)}
            />
          </Campo>
          <Campo etiqueta="Anticipo (€)" ayuda="Lo que ya te han pagado. Vacío si nada." error={errores.anticipo}>
            <input
              className="entrada"
              inputMode="decimal"
              value={anticipo}
              onChange={(e) => setAnticipo(e.target.value)}
              placeholder="0,00"
              aria-invalid={Boolean(errores.anticipo)}
            />
          </Campo>
        </div>
        <Campo etiqueta="Notas (opcional)" error={errores.notas}>
          <textarea
            className="entrada min-h-24 py-3"
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            placeholder="Alergias, mensaje de la tarta, cómo lo recoge…"
          />
        </Campo>
      </fieldset>

      {/* Los errores de cada campo pueden haber quedado arriba, fuera de la vista: se repiten aquí */}
      <AvisoError mensaje={Object.keys(errores).length > 0 ? Object.values(errores).join(". ") : error} />
      <PieFormulario>
        <button type="button" className="boton boton-secundario" onClick={alCancelar}>
          Cancelar
        </button>
        <button type="submit" className="boton boton-acento" disabled={enviando || sinCantidad.length > 0}>
          {enviando ? "Creando…" : "Crear pedido"}
        </button>
      </PieFormulario>
    </form>
  );
}
