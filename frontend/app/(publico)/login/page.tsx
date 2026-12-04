"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { AvisoError, Campo } from "@/components/formulario";
import { iniciarSesion } from "@/lib/auth";
import { useEnvio } from "@/lib/hooks";

export default function PaginaLogin() {
  const router = useRouter();
  const [nombreDeUsuario, setNombreDeUsuario] = useState("");
  const [contrasena, setContrasena] = useState("");
  const { enviando, error, errores, enviar } = useEnvio();

  function entrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault(); // que el navegador no recargue la página
    enviar(async () => {
      await iniciarSesion(nombreDeUsuario, contrasena);
      router.replace("/"); // replace: el login no se queda en el historial
    });
  }

  return (
    <form onSubmit={entrar} className="space-y-5" noValidate>
      <h1 className="sr-only">Entrar</h1>
      <Campo etiqueta="Usuario" error={errores.nombreDeUsuario}>
        <input
          className="entrada"
          value={nombreDeUsuario}
          onChange={(e) => setNombreDeUsuario(e.target.value)}
          autoComplete="username"
          autoCapitalize="none"
          aria-invalid={Boolean(errores.nombreDeUsuario)}
        />
      </Campo>
      <Campo etiqueta="Contraseña" error={errores.contrasena}>
        <input
          type="password"
          className="entrada"
          value={contrasena}
          onChange={(e) => setContrasena(e.target.value)}
          autoComplete="current-password"
          aria-invalid={Boolean(errores.contrasena)}
        />
      </Campo>

      <AvisoError mensaje={error} />

      <button type="submit" className="boton w-full" disabled={enviando}>
        {enviando ? "Entrando…" : "Entrar"}
      </button>

      <Link href="/recuperar" className="inline-flex min-h-11 items-center text-niebla underline underline-offset-4">
        He olvidado mi contraseña
      </Link>
    </form>
  );
}
