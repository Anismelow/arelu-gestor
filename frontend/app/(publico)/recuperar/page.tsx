"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import { AvisoError, Campo } from "@/components/formulario";
import { api } from "@/lib/api";
import { useEnvio } from "@/lib/hooks";

export default function PaginaRecuperar() {
  const [email, setEmail] = useState("");
  const [enviado, setEnviado] = useState(false);
  const { enviando, error, errores, enviar } = useEnvio();

  function pedirCodigo(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    enviar(async () => {
      await api("/api/auth/recuperar", "POST", { email });
      setEnviado(true);
    });
  }

  // El backend responde lo mismo exista o no el email (para no revelar quién tiene cuenta)
  if (enviado) {
    return (
      <div className="space-y-5">
        <h1 className="titulo text-4xl">Revisa tu correo</h1>
        <p>
          Si <strong className="font-semibold">{email}</strong> pertenece a un usuario, te hemos enviado un código.
          Caduca en 30 minutos y solo sirve una vez.
        </p>
        <Link href="/restablecer" className="boton w-full">
          Ya tengo el código
        </Link>
        <Link href="/login" className="inline-flex min-h-11 items-center text-niebla underline underline-offset-4">
          Volver a entrar
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={pedirCodigo} className="space-y-5" noValidate>
      <h1 className="titulo text-4xl">Recuperar la contraseña</h1>
      <p className="text-niebla">Escribe el email de tu usuario y te mandaremos un código para crear una nueva.</p>
      <Campo etiqueta="Email" error={errores.email}>
        <input
          type="email"
          className="entrada"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          aria-invalid={Boolean(errores.email)}
        />
      </Campo>
      <AvisoError mensaje={error} />
      <button type="submit" className="boton w-full" disabled={enviando}>
        {enviando ? "Enviando…" : "Enviarme el código"}
      </button>
      <Link href="/login" className="inline-flex min-h-11 items-center text-niebla underline underline-offset-4">
        Volver a entrar
      </Link>
    </form>
  );
}
