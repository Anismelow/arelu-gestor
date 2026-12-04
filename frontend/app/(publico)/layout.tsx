/** Marco de las pantallas sin sesión (entrar y recuperar la contraseña). */
export default function LayoutPublico({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <p className="titulo text-[5.5rem] leading-[0.8] sm:text-[7rem]">Arelú</p>
      <p className="mt-3 mb-10 text-niebla">Compras, productos y precios del obrador.</p>
      {children}
    </main>
  );
}
