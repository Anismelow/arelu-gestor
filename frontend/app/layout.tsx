import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Bricolage_Grotesque } from "next/font/google";
import "./globals.css";

/** Texto: diseñada para leerse bien (no confunde 1/l/I ni 0/O): clave con precios y cantidades. */
const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  variable: "--font-atkinson",
  display: "swap",
});

/** Títulos y precios: grotesca con carácter; usamos su eje de anchura para estrecharla. */
const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  axes: ["wdth", "opsz"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Arelú", template: "%s | Arelú" },
  description: "Compras, productos y precios del obrador Arelú",
};

export const viewport: Viewport = {
  themeColor: "#f4f2f7",
  viewportFit: "cover", // permite usar la zona de la "barbilla" del iPhone (safe-area)
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${atkinson.variable} ${bricolage.variable}`}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
