"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";

import { AvisoError, Campo } from "@/components/formulario";
import { api } from "@/lib/api";
import { useEnvio } from "@/lib/hooks";

/** Leer ?codigo= de la URL obliga a envolverlo en <Suspense> (así lo pide Next.js). */
export default function PaginaRestablecer() {
  return (
    <Suspense>
      <FormularioRestablecer />
    </Suspense>
  );
}

function FormularioRestablecer() {
  const parametros = useSearchParams();
  // Cuando el correo traiga un enlace con ?codigo=..., ya vendrá rellenado
  const [codigo, setCodigo] = useState(parametros.get("codigo") ?? "");
  const [nuevaContrasena, setNuevaContrasena] = useState("");
  const [repetida, setRepetida] = useState("");
  const [cambiada, setCambiada] = useState(false);
  const { enviando, error, errores, enviar } = useEnvio();

  const noCoinciden = repetida !== "" && repetida !== nuevaContrasena;

  function cambiar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (noCoinciden) return;
    enviar(async () => {
      await api("/api/auth/restablecer", "POST", { codigo: codigo.trim(), nuevaContrasena });
      setCambiada(true);
    });
  }

  if (cambiada) {
    return (
      <div className="space-y-5">
        <h1 className="titulo text-4xl">Contraseña cambiada</h1>
        <p>Ya puedes entrar con tu contraseña nueva.</p>
        <Link href="/login" className="boton w-full">
          Entrar
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={cambiar} className="space-y-5" noValidate>
      <h1 className="titulo text-4xl">Nueva contraseña</h1>
      <Campo etiqueta="Código del correo" error={errores.codigo}>
        <input
          className="entrada"
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
          autoComplete="one-time-code"
          autoCapitalize="none"
          aria-invalid={Boolean(errores.codigo)}
        />
      </Campo>
      <Campo etiqueta="Contraseña nueva" error={errores.nuevaContrasena} ayuda="Entre 10 y 72 caracteres">
        <input
          type="password"
          className="entrada"
          value={nuevaContrasena}
          onChange={(e) => setNuevaContrasena(e.target.value)}
          autoComplete="new-password"
          aria-invalid={Boolean(errores.nuevaContrasena)}
        />
      </Campo>
      <Campo etiqueta="Repite la contraseña" error={noCoinciden ? "No coincide con la de arriba" : undefined}>
        <input
          type="password"
          className="entrada"
          value={repetida}
          onChange={(e) => setRepetida(e.target.value)}
          autoComplete="new-password"
          aria-invalid={noCoinciden}
        />
      </Campo>
      <AvisoError mensaje={error} />
      <button type="submit" className="boton w-full" disabled={enviando || noCoinciden}>
        {enviando ? "Cambiando…" : "Cambiar contraseña"}
      </button>
      <Link href="/login" className="inline-flex min-h-11 items-center text-niebla underline underline-offset-4">
        Volver a entrar
      </Link>
    </form>
  );
}
