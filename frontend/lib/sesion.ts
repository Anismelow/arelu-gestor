/**
 * Dónde vive el token en el navegador y qué dice por dentro.
 *
 * ⚠️ Leer el token aquí solo sirve para la PANTALLA (enseñar u ocultar el menú de usuarios).
 * Quien decide de verdad lo que se puede hacer es el backend, que comprueba la firma.
 */

const CLAVE_TOKEN = "arelu.token";

export type DatosSesion = {
  usuario: string;
  esAdmin: boolean;
  expiraEn: number; // milisegundos desde 1970
};

export function guardarToken(token: string): void {
  localStorage.setItem(CLAVE_TOKEN, token);
}

export function leerToken(): string | null {
  // En el servidor de Next.js no existe localStorage
  if (typeof window === "undefined") {
    return null;
  }
  return localStorage.getItem(CLAVE_TOKEN);
}

export function borrarToken(): void {
  localStorage.removeItem(CLAVE_TOKEN);
}

/** El JWT es "cabecera.datos.firma": los datos van en Base64URL (se leen, pero no se pueden cambiar sin romper la firma). */
export function leerDatosDelToken(token: string): DatosSesion | null {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(base64), (letra) => letra.charCodeAt(0));
    const datos = JSON.parse(new TextDecoder().decode(bytes)) as { sub: string; exp: number; roles?: string[] };
    return {
      usuario: datos.sub,
      esAdmin: (datos.roles ?? []).includes("ROLE_ADMIN"),
      expiraEn: datos.exp * 1000,
    };
  } catch {
    return null;
  }
}
