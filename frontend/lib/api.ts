import { borrarToken, leerToken } from "./sesion";

/** Un error de la API, con el mensaje (detail) que manda el GlobalExceptionHandler de Spring. */
export class ApiError extends Error {
  readonly status: number;
  readonly errores?: Record<string, string>;

  constructor(status: number, mensaje: string, errores?: Record<string, string>) {
    super(mensaje);
    this.status = status;
    this.errores = errores;
  }
}

type Metodo = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** La ÚNICA forma de llamar al backend: pone el token, traduce los errores y gestiona la sesión caducada. */
export async function api<T>(ruta: string, metodo: Metodo = "GET", cuerpo?: unknown): Promise<T> {
  // PREPARAR: cabeceras (con el token, si hay sesión)
  const token = leerToken();
  const cabeceras: Record<string, string> = { "Content-Type": "application/json" };
  if (token) {
    cabeceras.Authorization = `Bearer ${token}`;
  }

  // EJECUTAR
  const respuesta = await fetch(ruta, {
    method: metodo,
    headers: cabeceras,
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });

  // COMPROBAR: había sesión pero el servidor dice 401 → el token ha caducado
  if (respuesta.status === 401 && token) {
    borrarToken();
    // Recarga completa a propósito: así no queda en memoria nada de la sesión caducada
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/login";
  }

  // COMPROBAR: cualquier error → ApiError con el mensaje del backend
  if (!respuesta.ok) {
    const problema = (await respuesta.json().catch(() => null)) as {
      detail?: string;
      errores?: Record<string, string>;
    } | null;
    throw new ApiError(respuesta.status, problema?.detail ?? mensajePorDefecto(respuesta.status), problema?.errores);
  }

  // DEVOLVER: 202 y 204 no traen cuerpo
  if (respuesta.status === 202 || respuesta.status === 204) {
    return undefined as T;
  }
  return (await respuesta.json()) as T;
}

/** Texto para enseñar cuando algo falla. */
export function mensajeDeError(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  return "No hay conexión con el servidor. Comprueba que está encendido y vuelve a intentarlo.";
}

function mensajePorDefecto(status: number): string {
  if (status === 403) {
    return "Tu usuario no tiene permiso para esto.";
  }
  if (status >= 500) {
    return "El servidor no responde ahora mismo. Vuelve a intentarlo en un momento.";
  }
  return `La petición ha fallado (código ${status}).`;
}
