import type { NextConfig } from "next";

/** Dónde está la API de Spring Boot. En producción se cambia con la variable de entorno BACKEND_URL. */
const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8080";

const nextConfig: NextConfig = {
  // Imagen de Docker pequeña: el build deja un server.js con solo las dependencias que se usan
  output: "standalone",
  // El indicador de desarrollo ("N") arriba: abajo taparía la barra de navegación del móvil
  devIndicators: { position: "top-right" },
  // Proxy: el navegador llama a /api/... de ESTA web y Next.js lo reenvía a Spring Boot.
  // Para el navegador solo hay una web, así que no hay problemas de CORS.
  async rewrites() {
    return [
      {
        source: "/api/:ruta*",
        destination: `${BACKEND_URL}/api/:ruta*`,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
