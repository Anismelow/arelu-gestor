"use client";

import { useEffect, useState } from "react";

import { api, ApiError, mensajeDeError } from "./api";

type EstadoDatos<T> = {
  datos?: T;
  error?: string;
  cargando: boolean;
};

/**
 * Pide datos al backend al abrir la pantalla.
 * recargar() los vuelve a pedir (por ejemplo, después de crear algo).
 */
export function useDatos<T>(ruta: string) {
  const [estado, setEstado] = useState<EstadoDatos<T>>({ cargando: true });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelado = false; // si la pantalla se cierra antes de que llegue la respuesta, se ignora
    api<T>(ruta)
      .then((datos) => {
        if (!cancelado) setEstado({ datos, cargando: false });
      })
      .catch((error) => {
        if (!cancelado) setEstado({ error: mensajeDeError(error), cargando: false });
      });
    return () => {
      cancelado = true;
    };
  }, [ruta, version]);

  return { ...estado, recargar: () => setVersion((v) => v + 1) };
}

/** Lo que todo formulario necesita: "enviando…", el mensaje de error y los errores de cada campo. */
export function useEnvio() {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errores, setErrores] = useState<Record<string, string>>({});

  async function enviar(accion: () => Promise<void>) {
    setEnviando(true);
    setError(null);
    setErrores({});
    try {
      await accion();
    } catch (e) {
      setError(mensajeDeError(e));
      if (e instanceof ApiError && e.errores) {
        setErrores(e.errores);
      }
    } finally {
      setEnviando(false);
    }
  }

  return { enviando, error, errores, enviar };
}
