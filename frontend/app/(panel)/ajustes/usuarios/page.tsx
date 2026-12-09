"use client";

import { useState, type FormEvent } from "react";

import { AvisoError, Campo, Opciones, PieFormulario } from "@/components/formulario";
import { Hoja } from "@/components/hoja";
import { Cabecera, Cargando, ErrorCarga, Seccion } from "@/components/pantalla";
import { useSesion } from "@/components/sesion";
import { api } from "@/lib/api";
import { NOMBRE_ROL } from "@/lib/formato";
import { useDatos, useEnvio } from "@/lib/hooks";
import type { Rol, Usuario } from "@/lib/tipos";

export default function PaginaUsuarios() {
  const { esAdmin } = useSesion();

  // Ocultarlo es solo por comodidad: quien lo impide de verdad es el backend (403)
  if (!esAdmin) {
    return (
      <>
        <Cabecera titulo="Usuarios" volverA={{ href: "/ajustes", texto: "Ajustes" }} />
        <p className="aviso-error">Solo la administración puede gestionar los usuarios.</p>
      </>
    );
  }
  return <ListaUsuarios />;
}

function ListaUsuarios() {
  const usuarios = useDatos<Usuario[]>("/api/usuarios");
  const [creando, setCreando] = useState(false);
  const [desactivando, setDesactivando] = useState<Usuario | null>(null);

  const activos = usuarios.datos?.filter((u) => u.activo) ?? [];
  const inactivos = usuarios.datos?.filter((u) => !u.activo) ?? [];

  return (
    <>
      <Cabecera
        titulo="Usuarios"
        descripcion="Quién puede entrar en la app."
        volverA={{ href: "/ajustes", texto: "Ajustes" }}
        accion={
          <button type="button" className="boton" onClick={() => setCreando(true)}>
            Añadir usuario
          </button>
        }
      />

      {usuarios.cargando && <Cargando />}
      {usuarios.error && <ErrorCarga mensaje={usuarios.error} alReintentar={usuarios.recargar} />}

      {activos.length > 0 && (
        <Seccion titulo="Pueden entrar">
          <ul className="grupo">
            {activos.map((usuario) => (
              <li key={usuario.id} className="fila">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{usuario.nombreDeUsuario}</p>
                  <p className="truncate text-[0.95rem] text-niebla">
                    {NOMBRE_ROL[usuario.rol]}, {usuario.email}
                  </p>
                </div>
                <button
                  type="button"
                  className="min-h-11 shrink-0 px-2 text-[0.95rem] text-niebla underline underline-offset-4"
                  onClick={() => setDesactivando(usuario)}
                >
                  Quitar acceso
                </button>
              </li>
            ))}
          </ul>
        </Seccion>
      )}

      {inactivos.length > 0 && (
        <Seccion titulo="Sin acceso">
          <ul className="grupo">
            {inactivos.map((usuario) => (
              <li key={usuario.id} className="fila text-niebla">
                <span className="truncate">{usuario.nombreDeUsuario}</span>
                <span className="text-[0.95rem]">{NOMBRE_ROL[usuario.rol]}</span>
              </li>
            ))}
          </ul>
        </Seccion>
      )}

      <Hoja abierta={creando} titulo="Nuevo usuario" alCerrar={() => setCreando(false)}>
        <FormularioUsuario
          alGuardar={() => {
            setCreando(false);
            usuarios.recargar();
          }}
          alCancelar={() => setCreando(false)}
        />
      </Hoja>

      <Hoja abierta={desactivando !== null} titulo="¿Quitar el acceso?" alCerrar={() => setDesactivando(null)}>
        {desactivando && (
          <ConfirmarDesactivar
            usuario={desactivando}
            alTerminar={() => {
              setDesactivando(null);
              usuarios.recargar();
            }}
            alCancelar={() => setDesactivando(null)}
          />
        )}
      </Hoja>
    </>
  );
}

function FormularioUsuario({ alGuardar, alCancelar }: { alGuardar: () => void; alCancelar: () => void }) {
  const [nombreDeUsuario, setNombreDeUsuario] = useState("");
  const [email, setEmail] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [rol, setRol] = useState<Rol | null>("SUB_ADMIN");
  const { enviando, error, errores, enviar } = useEnvio();

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    enviar(async () => {
      await api("/api/usuarios", "POST", { nombreDeUsuario, email, contrasena, rol });
      alGuardar();
    });
  }

  return (
    <form onSubmit={guardar} className="space-y-5" noValidate>
      <Campo etiqueta="Nombre de usuario" error={errores.nombreDeUsuario}>
        <input
          className="entrada"
          value={nombreDeUsuario}
          onChange={(e) => setNombreDeUsuario(e.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          autoFocus
          aria-invalid={Boolean(errores.nombreDeUsuario)}
        />
      </Campo>
      <Campo etiqueta="Email" error={errores.email} ayuda="Para recuperar la contraseña si se olvida">
        <input
          type="email"
          className="entrada"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="off"
          aria-invalid={Boolean(errores.email)}
        />
      </Campo>
      <Campo etiqueta="Contraseña" error={errores.contrasena} ayuda="Entre 10 y 72 caracteres">
        <input
          type="password"
          className="entrada"
          value={contrasena}
          onChange={(e) => setContrasena(e.target.value)}
          autoComplete="new-password"
          aria-invalid={Boolean(errores.contrasena)}
        />
      </Campo>
      <Opciones
        etiqueta="Qué puede hacer"
        opciones={[
          { valor: "SUB_ADMIN", texto: "Gestión del obrador" },
          { valor: "ADMIN", texto: "Administración" },
        ]}
        valor={rol}
        alCambiar={setRol}
        error={errores.rol}
      />
      <p className="text-[0.95rem] text-niebla">La administración, además, gestiona los usuarios.</p>
      <AvisoError mensaje={error} />
      <PieFormulario>
        <button type="button" className="boton boton-secundario" onClick={alCancelar}>
          Cancelar
        </button>
        <button type="submit" className="boton" disabled={enviando}>
          {enviando ? "Guardando…" : "Añadir usuario"}
        </button>
      </PieFormulario>
    </form>
  );
}

function ConfirmarDesactivar({
  usuario,
  alTerminar,
  alCancelar,
}: {
  usuario: Usuario;
  alTerminar: () => void;
  alCancelar: () => void;
}) {
  const { enviando, error, enviar } = useEnvio();

  return (
    <div className="space-y-5">
      <p>
        <strong className="font-semibold">{usuario.nombreDeUsuario}</strong> no podrá volver a entrar. Lo que haya hecho
        se conserva.
      </p>
      <AvisoError mensaje={error} />
      <PieFormulario>
        <button type="button" className="boton boton-secundario" onClick={alCancelar}>
          Cancelar
        </button>
        <button
          type="button"
          className="boton boton-peligro"
          disabled={enviando}
          onClick={() =>
            enviar(async () => {
              await api(`/api/usuarios/${usuario.id}/desactivar`, "PATCH");
              alTerminar();
            })
          }
        >
          {enviando ? "Quitando…" : "Quitar acceso"}
        </button>
      </PieFormulario>
    </div>
  );
}
