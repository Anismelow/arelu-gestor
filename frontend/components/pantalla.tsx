import Link from "next/link";

import { IconoVolver } from "./iconos";

/** Título de cada pantalla, con una acción opcional a la derecha y un enlace para volver. */
export function Cabecera({
  titulo,
  descripcion,
  accion,
  volverA,
}: {
  titulo: string;
  descripcion?: React.ReactNode;
  accion?: React.ReactNode;
  volverA?: { href: string; texto: string };
}) {
  return (
    <header className="mb-7">
      {volverA && (
        <Link
          href={volverA.href}
          className="-ml-1 mb-3 inline-flex min-h-11 items-center gap-1 font-semibold text-niebla"
        >
          <IconoVolver className="size-5" />
          {volverA.texto}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="titulo text-[2.75rem] md:text-6xl">{titulo}</h1>
          {descripcion && <p className="mt-2 text-niebla">{descripcion}</p>}
        </div>
        {accion}
      </div>
    </header>
  );
}

export function Seccion({ titulo, children, className = "" }: { titulo: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`mb-9 ${className}`}>
      <h2 className="subtitulo-seccion">{titulo}</h2>
      {children}
    </section>
  );
}

export function Cargando() {
  return (
    <p className="py-10 text-center text-niebla" role="status">
      Cargando…
    </p>
  );
}

/** Pantalla vacía: no es un callejón sin salida, invita a la acción. */
export function Vacio({ texto, accion }: { texto: string; accion?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-linea px-6 py-10 text-center">
      <p className="mx-auto max-w-sm text-niebla">{texto}</p>
      {accion && <div className="mt-5">{accion}</div>}
    </div>
  );
}

export function ErrorCarga({ mensaje, alReintentar }: { mensaje: string; alReintentar: () => void }) {
  return (
    <div className="aviso-error flex flex-col items-start gap-3">
      <p role="alert">{mensaje}</p>
      <button type="button" className="boton boton-secundario" onClick={alReintentar}>
        Reintentar
      </button>
    </div>
  );
}
