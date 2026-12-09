import { Suspense } from "react";

import { Navegacion } from "@/components/navegacion";
import { Cargando } from "@/components/pantalla";
import { ProveedorSesion } from "@/components/sesion";

/**
 * Marco de todas las pantallas privadas.
 * El grupo "(panel)" no aparece en la URL: solo sirve para compartir este layout.
 */
export default function LayoutPanel({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<Cargando />}>
      <ProveedorSesion>
        <Navegacion />
        <div className="lg:pl-64">
          {/* pb-32: hueco para que la barra de abajo no tape el final de la página en el móvil */}
          <main className="mx-auto max-w-3xl px-4 pt-8 pb-32 sm:px-6 md:pt-10 lg:px-10 lg:pb-16">{children}</main>
        </div>
      </ProveedorSesion>
    </Suspense>
  );
}
