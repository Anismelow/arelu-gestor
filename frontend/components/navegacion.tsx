"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { IconoAjustes, IconoCalcular, IconoIngredientes, IconoMas, IconoPedidos, IconoVentas } from "./iconos";
import { useSesion } from "./sesion";

// La portada son los pedidos: es lo primero que hay que ver al abrir la app.
// Las recetas cuelgan de Calcular (se usan allí); los productos, de Ajustes (es el catálogo: se toca poco).
// Ventas solo sale en la barra lateral del PC: en el móvil no cabe una sexta pestaña,
// y se llega desde la tarjeta "Vendido este mes" de Pedidos.
const SECCIONES = [
  { href: "/", texto: "Pedidos", Icono: IconoPedidos, tambien: ["/pedidos"] },
  { href: "/ventas", texto: "Ventas", Icono: IconoVentas, tambien: [] },
  { href: "/calculadora", texto: "Calcular", Icono: IconoCalcular, tambien: ["/recetas"] },
  { href: "/ingredientes", texto: "Ingredientes", Icono: IconoIngredientes, tambien: [] },
  { href: "/ajustes", texto: "Ajustes", Icono: IconoAjustes, tambien: ["/productos"] },
] as const;

const REGISTRAR_COMPRA = "/compras/nueva";

/** Una sección está activa en su página, en sus subpáginas y en las que cuelgan de ella ("/" solo en "/"). */
function estaActiva({ href, tambien }: (typeof SECCIONES)[number], ruta: string): boolean {
  if (ruta === href) return true;
  const bases: readonly string[] = href === "/" ? tambien : [href, ...tambien];
  return bases.some((base) => ruta === base || ruta.startsWith(`${base}/`));
}

/**
 * Móvil y tablet: barra abajo (al alcance del pulgar) con "registrar compra" en el centro,
 * que es lo que más se hace, muchas veces en el propio súper.
 * PC: barra lateral a la izquierda.
 */
export function Navegacion() {
  const ruta = usePathname();
  const { usuario, cerrarSesion } = useSesion();
  const [pedidos, ventas, calcular, ingredientes, ajustes] = SECCIONES;

  /** 'tambienEn': otra sección que, en el móvil, cuelga de esta (Ventas de Pedidos). */
  function enlaceInferior(seccion: (typeof SECCIONES)[number], tambienEn?: (typeof SECCIONES)[number]) {
    const { href, texto, Icono } = seccion;
    const activa = estaActiva(seccion, ruta) || (tambienEn !== undefined && estaActiva(tambienEn, ruta));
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
          {enlaceInferior(pedidos, ventas)}
          {enlaceInferior(calcular)}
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
          {enlaceInferior(ingredientes)}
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
            {SECCIONES.map((seccion) => {
              const { href, texto, Icono } = seccion;
              const activa = estaActiva(seccion, ruta);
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
