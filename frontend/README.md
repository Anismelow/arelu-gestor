# Arelú · Frontend

La web de Arelú: Next.js 16 (App Router), React 19, TypeScript y Tailwind CSS 4. Está pensada primero para el móvil: en el móvil la navegación va en una barra abajo, y en el ordenador, en una barra lateral.

Todos los datos vienen de la API de Spring Boot (`backend/`). Cómo arrancar todo el proyecto: [README de la raíz](../README.md).

## Arrancar

Con la base de datos y el backend en marcha:

```bash
npm install
npm run dev
```

Abre `http://localhost:3000`.

| Variable | Para qué | Por defecto |
|---|---|---|
| `BACKEND_URL` | Dónde está la API de Spring Boot | `http://localhost:8080` |

> En producción, `BACKEND_URL` tiene que estar definida **al ejecutar `npm run build`**: las redirecciones a la API se fijan al construir la web.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Construye la versión de producción |
| `npm run start` | Arranca la versión ya construida |
| `npm run lint` | Revisa el código con ESLint |
| `npx tsc --noEmit` | Comprueba los tipos sin generar nada |

## Estructura

```
frontend/
├── app/
│   ├── (publico)/              # sin sesión
│   │   ├── login/
│   │   ├── recuperar/          # pedir el código por correo
│   │   └── restablecer/        # poner la contraseña nueva con el código
│   └── (panel)/                # con sesión
│       ├── page.tsx            # inicio = Pedidos: pendientes, entregados, cancelados y lo vendido este mes
│       ├── pedidos/[id]/       # un pedido: cambiar datos y precio, entregar, cancelar
│       ├── calculadora/        # presupuesto en vivo, desde cero o desde una receta, y "Crear pedido"
│       ├── recetas/            # lista, nueva y [id] para editar
│       ├── ventas/             # informe por fechas
│       ├── ingredientes/       # lista y [id] con su historial de compras
│       ├── compras/nueva/      # apuntar una compra
│       ├── productos/          # catálogo: crear, renombrar, retirar y volver a usar
│       └── ajustes/            # precio por hora, margen, gastos, tiendas y usuarios
├── components/                 # piezas compartidas: hoja, formulario, navegación, iconos...
└── lib/
    ├── api.ts                  # la única forma de llamar al backend
    ├── sesion.ts · auth.ts     # el token y el login
    ├── hooks.ts                # useDatos (cargar) y useEnvio (guardar)
    ├── calculo.ts              # useCalculoEnVivo, para la calculadora
    ├── lineas.ts               # las líneas de ingredientes de recetas y presupuestos
    ├── formato.ts              # euros, fechas y unidades, en castellano
    └── tipos.ts                # los tipos de lo que devuelve la API
```

Los paréntesis de `(publico)` y `(panel)` agrupan pantallas sin cambiar la URL: `(panel)/ventas` se abre en `/ventas`. Cada grupo tiene su propio `layout.tsx`, y el del panel es el que pone la navegación y pide la sesión.

## Decisiones

- **Una sola web para el navegador.** Next.js reenvía todo lo que va a `/api/...` al backend (`rewrites` en `next.config.ts`), así que no hace falta configurar CORS.
- **Una única función `api()`.** Pone el token, convierte los errores del backend (ProblemDetail) en mensajes para la pantalla y, si la sesión caduca, vuelve al login. Ninguna pantalla llama a `fetch` por su cuenta.
- **El cálculo lo hace el backend.** La calculadora manda los datos cuando se deja de teclear (350 ms) y descarta las respuestas que llegan tarde, para que nunca se vea un precio de una versión anterior.
- **Fechas en hora local.** Para pasar una fecha a texto se usa `aIso()`, nunca `toISOString()`: esta última convierte a UTC y, cerca de medianoche, puede cambiar el día.
- **Hojas con `<dialog>` nativo.** El navegador ya gestiona el foco, la tecla Esc y el fondo bloqueado, sin librerías.

> `AGENTS.md` lo crea y lo actualiza `next dev`: si lo borras, vuelve a aparecer.
