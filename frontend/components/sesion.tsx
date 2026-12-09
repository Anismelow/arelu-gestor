"use client";

import { useRouter } from "next/navigation";
import { createContext, use, useEffect, useState } from "react";
import { browser } from "react-dom";

import { borrarToken, leerDatosDelToken, leerToken, type DatosSesion } from "@/lib/sesion";

type Sesion = DatosSesion & { cerrarSesion: () => void };

const ContextoSesion = createContext<Sesion | null>(null);

/** Cualquier pantalla del panel puede saber quién ha entrado y si es administrador. */
export function useSesion(): Sesion {
  const sesion = use(ContextoSesion);
  if (!sesion) {
    throw new Error("useSesion() solo funciona dentro de <ProveedorSesion>");
  }
  return sesion;
}

/**
 * Guardián de todas las pantallas privadas: sin sesión válida, al login.
 * use(browser()) hace que esto se pinte solo en el navegador, que es donde vive el token.
 */
export function ProveedorSesion({ children }: { children: React.ReactNode }) {
  use(browser("La sesión se guarda en el localStorage del navegador"));

  const router = useRouter();
  const [datos] = useState(() => {
    const token = leerToken();
    const leidos = token ? leerDatosDelToken(token) : null;
    // Un token caducado vale lo mismo que no tenerlo
    return leidos && leidos.expiraEn > Date.now() ? leidos : null;
  });

  useEffect(() => {
    if (!datos) {
      borrarToken();
      router.replace("/login");
    }
  }, [datos, router]);

  if (!datos) {
    return null;
  }

  function cerrarSesion() {
    borrarToken();
    router.replace("/login");
  }

  return <ContextoSesion value={{ ...datos, cerrarSesion }}>{children}</ContextoSesion>;
}
