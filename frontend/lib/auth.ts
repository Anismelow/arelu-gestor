import { api } from "./api";
import { guardarToken } from "./sesion";
import type { TokenResponse } from "./tipos";

/**
 * Va en un archivo aparte de sesion.ts para evitar un import circular:
 * api.ts usa sesion.ts, y esto usa api.ts.
 */
export async function iniciarSesion(nombreDeUsuario: string, contrasena: string): Promise<void> {
  const respuesta = await api<TokenResponse>("/api/auth/login", "POST", { nombreDeUsuario, contrasena });
  guardarToken(respuesta.token);
}
