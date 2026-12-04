"use client";

import { useEffect, useId, useRef } from "react";

type Props = {
  abierta: boolean;
  titulo: string;
  alCerrar: () => void;
  children: React.ReactNode;
};

/**
 * Formulario emergente: sube desde abajo en el móvil (al alcance del pulgar)
 * y aparece centrado en tablet y PC.
 * Usa <dialog> nativo: el navegador ya gestiona el foco, la tecla Esc y el fondo bloqueado.
 */
export function Hoja({ abierta, titulo, alCerrar, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (abierta && !dialogo.open) dialogo.showModal();
    if (!abierta && dialogo.open) dialogo.close();
  }, [abierta]);

  return (
    <dialog
      ref={ref}
      className="hoja"
      aria-labelledby={idTitulo}
      onClose={alCerrar}
      // Un clic en el fondo oscuro (fuera del contenido) cierra la hoja
      onClick={(evento) => {
        if (evento.target === ref.current) alCerrar();
      }}
    >
      <div className="hoja-contenido">
        <div className="hoja-asa" aria-hidden="true" />
        <h2 id={idTitulo} className="titulo mb-5 text-3xl">
          {titulo}
        </h2>
        {/* Solo se monta abierta: así el formulario empieza limpio cada vez */}
        {abierta && children}
      </div>
    </dialog>
  );
}
