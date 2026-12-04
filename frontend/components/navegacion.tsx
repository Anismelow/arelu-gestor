"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { IconoAjustes, IconoIngredientes, IconoInicio, IconoMas, IconoProductos } from "./iconos";
import { useSesion } from "./sesion";

const SECCIONES = [
  { href: "/", texto: "Inicio", Icono: IconoInicio },
  { href: "/ingredientes", texto: "Ingredientes", Icono: IconoIngredientes },
  { href: "/productos", texto: "Productos", Icono: IconoProductos },
  { href: "/ajustes", texto: "Ajustes", Icono: IconoAjustes },
] as const;

const REGISTRAR_COMPRA = "/compras/nueva";

/** "/" solo cuenta como activa en el inicio; las demás también en sus subpáginas. */
function estaActiva(href: string, ruta: string): boolean {
  return href === "/" ? ruta === "/" : ruta === href || ruta.startsWith(`${href}/`);
}

/**
 * Móvil y tablet: barra abajo (al alcance del pulgar) con "registrar compra" en el centro,
 * que es lo que más se hace, muchas veces en el propio súper.
 * PC: barra lateral a la izquierda.
 */
export function Navegacion() {
  const ruta = usePathname();
  const { usuario, cerrarSesion } = useSesion();
  const [inicio, ingredientes, productos, ajustes] = SECCIONES;

  function enlaceInferior({ href, texto, Icono }: (typeof SECCIONES)[number]) {
    const activa = estaActiva(href, ruta);
    return (
      <li key={href}>
        <Link
          href={href}
          aria-current={activa ? "page" : undefined}
          className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[0.8rem] font-semibold ${
            activa ? "text-frambuesa" : "text-niebla"
          }`}
        >
          <Icono />
          {texto}
        </Link>
      </li>
    );
  }

  return (
    <>
      {/* ---------- Móvil y tablet ---------- */}
      <nav
        aria-label="Secciones"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-linea bg-blanco pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="mx-auto grid max-w-xl grid-cols-5 items-end">
          {enlaceInferior(inicio)}
          {enlaceInferior(ingredientes)}
          <li className="flex justify-center">
            <Link
              href={REGISTRAR_COMPRA}
              aria-current={ruta === REGISTRAR_COMPRA ? "page" : undefined}
              className="flex -translate-y-3 flex-col items-center gap-1 text-[0.8rem] font-semibold text-frambuesa"
            >
              <span className="grid size-14 place-items-center rounded-full bg-frambuesa text-blanco shadow-[0_8px_18px_-6px_rgb(196_42_96/0.6)]">
                <IconoMas className="size-7" />
              </span>
              Compra
            </Link>
          </li>
          {enlaceInferior(productos)}
          {enlaceInferior(ajustes)}
        </ul>
      </nav>

      {/* ---------- PC ---------- */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-linea bg-blanco px-5 py-7 lg:flex">
        <p className="titulo px-3 text-5xl">Arelú</p>

        <Link href={REGISTRAR_COMPRA} className="boton boton-acento mt-8">
          <IconoMas className="size-5" />
          Registrar compra
        </Link>

        <nav aria-label="Secciones" className="mt-6">
          <ul className="space-y-1">
            {SECCIONES.map(({ href, texto, Icono }) => {
              const activa = estaActiva(href, ruta);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={activa ? "page" : undefined}
                    className={`flex min-h-12 items-center gap-3 rounded-xl px-3 font-semibold ${
                      activa ? "bg-frambuesa-suave text-frambuesa-oscura" : "text-niebla hover:bg-azucar"
                    }`}
                  >
                    <Icono />
                    {texto}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="mt-auto border-t border-linea px-3 pt-5">
          <p className="truncate font-semibold">{usuario}</p>
          <button type="button" onClick={cerrarSesion} className="mt-1 min-h-11 text-niebla underline underline-offset-4">
            Cerrar sesión
          </button>
        </div>
      </aside>
    </>
  );
}
