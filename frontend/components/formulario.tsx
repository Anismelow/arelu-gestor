"use client";

import { useId } from "react";

/** Etiqueta + campo + ayuda o error debajo. El error lo manda el backend (@NotBlank, @Size...). */
export function Campo({
  etiqueta,
  error,
  ayuda,
  children,
}: {
  etiqueta: string;
  error?: string;
  ayuda?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-semibold">{etiqueta}</span>
      {children}
      {error ? (
        <span className="mt-1.5 block text-[0.95rem] text-frambuesa-oscura">{error}</span>
      ) : (
        ayuda && <span className="mt-1.5 block text-[0.95rem] text-niebla">{ayuda}</span>
      )}
    </label>
  );
}

/** Varias opciones de las que solo vale una (como "Por peso / Por volumen / Por unidades"). */
export function Opciones<T extends string>({
  etiqueta,
  opciones,
  valor,
  alCambiar,
  error,
}: {
  etiqueta: string;
  opciones: { valor: T; texto: string }[];
  valor: T | null;
  alCambiar: (valor: T) => void;
  error?: string;
}) {
  const nombre = useId();
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">{etiqueta}</legend>
      <div className="segmentado">
        {opciones.map((opcion) => (
          <label key={opcion.valor} className="segmentado-opcion">
            <input
              type="radio"
              name={nombre}
              value={opcion.valor}
              checked={valor === opcion.valor}
              onChange={() => alCambiar(opcion.valor)}
              className="sr-only"
            />
            <span>{opcion.texto}</span>
          </label>
        ))}
      </div>
      {error && <p className="mt-1.5 text-[0.95rem] text-frambuesa-oscura">{error}</p>}
    </fieldset>
  );
}

export function AvisoError({ mensaje }: { mensaje: string | null | undefined }) {
  if (!mensaje) return null;
  return (
    <p role="alert" className="aviso-error">
      {mensaje}
    </p>
  );
}

/** Botones del pie de un formulario: en el móvil ocupan todo el ancho (fáciles de pulsar). */
export function PieFormulario({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">{children}</div>;
}
