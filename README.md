# Arelú · Gestor de Repostería

Aplicación web para gestionar un obrador de repostería artesanal: pedidos, ventas, recetas, compras de materia prima y cálculo del precio de cada pastel. Está pensada para usarse sobre todo desde el móvil.

## Para qué sirve

Los encargos llegan por WhatsApp y las ventas se apuntan en sitios distintos, así que es difícil saber cuánto se vende cada mes o si un pastel deja beneficio. Esta aplicación lo reúne todo en un solo lugar:

- **Pedidos:** cada encargo con su cliente, fecha y lugar de entrega, productos (sabor, relleno, decoración), anticipo y lo que falta por cobrar. El precio final se puede cambiar aunque el pedido ya esté creado, y se pueden apuntar pedidos antiguos con su fecha real.
- **Calculadora:** el coste real de un pastel (ingredientes, gastos y horas de trabajo) más el margen, para fijar un precio sin perder dinero. Se puede empezar de cero o cargar una receta guardada y escalarla a las personas o unidades del encargo. Desde el precio sugerido se crea el pedido directamente.
- **Recetas:** las recetas de siempre, con sus cantidades y para cuántas personas o unidades salen.
- **Ventas:** lo vendido entre dos fechas: total, coste, beneficio, ticket medio y desglose por mes y por producto.
- **Materia prima:** cada compra queda registrada, con su tienda, para ver cómo evolucionan los precios.
- **Productos y ajustes:** el catálogo (tartas, galletas, alfajores...), el precio por hora, el margen y los gastos que entran en todos los presupuestos.
- **Usuarios:** dos roles, administrador y subadministrador (con menos permisos).

## Stack

| Capa | Tecnología |
|---|---|
| Backend | Java 25 · Spring Boot 4.1 · Spring Data JPA · Spring Security (JWT) |
| Base de datos | PostgreSQL 17 · Flyway (migraciones) |
| Frontend | Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 |
| Documentación de la API | springdoc-openapi (Swagger UI) |
| Infraestructura | Docker · Docker Compose |

## Estructura

```
arelu-gestor/
├── docker-compose.yml          # PostgreSQL (desarrollo)
├── docker-compose.prod.yml     # las dos imágenes + PostgreSQL, para probar antes de subir
├── .env.example                # plantilla de la configuración (el .env real no se sube)
├── backend/                    # API REST con Spring Boot (+ Dockerfile)
│   └── src/main/
│       ├── java/io/github/anismelow/arelu/
│       │   ├── auth/           # login con JWT y recuperación de contraseña
│       │   ├── usuario/        # usuarios y roles
│       │   ├── materiaprima/   # ingredientes, compras, tiendas y precio de referencia
│       │   ├── producto/       # catálogo de productos
│       │   ├── configuracion/  # precio por hora, margen y gastos por defecto
│       │   ├── presupuesto/    # la calculadora
│       │   ├── receta/         # recetas guardadas
│       │   ├── pedido/         # pedidos
│       │   ├── venta/          # informe de ventas
│       │   └── shared/         # seguridad, errores, correo y configuración común
│       └── resources/
│           ├── application.properties
│           └── db/migration/   # V1 … V8 (Flyway)
└── frontend/                   # web con Next.js (+ Dockerfile, ver frontend/README.md)
    ├── app/
    │   ├── (publico)/          # login y recuperación de contraseña
    │   └── (panel)/            # pantallas con sesión: pedidos, calculadora, recetas, ventas...
    ├── components/             # piezas compartidas (hojas, formularios, navegación...)
    └── lib/                    # llamadas a la API, sesión, formatos y tipos
```

El backend se organiza **por funcionalidad**: cada paquete tiene dentro sus capas (`controller` → `service` → `repository`, más `model` y `dto`). Así todo lo de los pedidos está junto, y un cambio en pedidos no obliga a tocar diez carpetas.

## Cómo arrancarlo

### Requisitos

- Java 25
- Node.js 20.9 o superior
- Docker con Docker Compose

### Pasos

1. Crea tu `.env` a partir de la plantilla y rellena los valores:

   ```bash
   cp .env.example .env
   ```

   En Windows (PowerShell): `Copy-Item .env.example .env`

   - **`JWT_SECRETO`**: genera un secreto propio para firmar los tokens JWT:

     ```bash
     openssl rand -base64 32
     ```

     En Windows (PowerShell):

     ```powershell
     $bytes = New-Object byte[] 32; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes); [Convert]::ToBase64String($bytes)
     ```

   - **`MAIL_USUARIO`** y **`MAIL_CONTRASENA_APLICACION`**: una cuenta de Gmail con la verificación en dos pasos activada y una [contraseña de aplicación](https://myaccount.google.com/apppasswords) (16 caracteres, sin espacios).
   - **`ADMIN_USUARIO`**, **`ADMIN_CONTRASENA`** y **`ADMIN_EMAIL`**: los datos del administrador inicial. Al email le llegarán sus correos de recuperación de contraseña.
   - **`POSTGRES_DB`**, **`POSTGRES_USER`**, **`POSTGRES_PASSWORD`** y **`DB_PORT`**: la base de datos de Docker.

2. Levanta PostgreSQL:

   ```bash
   docker compose up -d
   docker compose ps    # espera a que salga "(healthy)"
   ```

3. Arranca el backend:

   ```bash
   cd backend
   ./mvnw spring-boot:run
   ```

   En Windows (PowerShell): `.\mvnw spring-boot:run`

   La API queda disponible en `http://localhost:8080`. Flyway crea las tablas la primera vez.

4. Arranca el frontend, en otra terminal:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

   Abre `http://localhost:3000` e inicia sesión con `ADMIN_USUARIO` y `ADMIN_CONTRASENA`.

> El frontend reenvía las llamadas a `/api/...` al backend, así que para el navegador solo hay una web y no hace falta configurar CORS. Si el backend no está en `http://localhost:8080`, indícalo con la variable `BACKEND_URL` (más en [frontend/README.md](frontend/README.md)).

### Parar

```bash
docker compose down
```

> ⚠️ `docker compose down -v` también borra el volumen, es decir, **todos los datos** de la base de datos.

### Copia de seguridad

```bash
docker exec arelu_db pg_dump -U arelu -d arelu -Fc --no-owner --no-privileges -f /tmp/arelu.dump
docker cp arelu_db:/tmp/arelu.dump ./arelu.dump
```

Para restaurarla en otro equipo, **antes de arrancar el backend** (así Flyway encuentra su historial y no intenta crear las tablas otra vez):

```bash
docker cp ./arelu.dump arelu_db:/tmp/arelu.dump
docker exec arelu_db pg_restore -U arelu -d arelu --no-owner --no-privileges /tmp/arelu.dump
```

> Cambia `arelu` por tu `POSTGRES_USER` y tu `POSTGRES_DB` si son otros. En PowerShell no uses `pg_dump ... > archivo`: la redirección trata la salida como texto y puede estropear el archivo. Por eso se crea dentro del contenedor y se saca con `docker cp`. Las copias **no se suben a git**: llevan datos reales.

## Despliegue (Docker Hub + Railway)

Se publican dos imágenes en Docker Hub: `arelu-gestor-backend` y `arelu-gestor-frontend`. En Railway corren junto a una base de datos PostgreSQL:

```
navegador ──► frontend (público, :3000) ──/api──► backend (privado, :8080) ──► PostgreSQL
```

El navegador solo habla con el frontend: Next.js reenvía `/api/...` al backend por la red privada de Railway, así que el backend no necesita dominio público ni CORS.

> ⚠️ Next.js guarda la dirección del backend **al construir** la imagen, no al arrancarla. Por defecto es `http://backend.railway.internal:8080`, así que en Railway el servicio del backend **tiene que llamarse `backend`**. Para otra dirección: `docker build --build-arg BACKEND_URL=http://otra:8080 ./frontend`.

### 1. Probar las imágenes en local

En el `.env` rellena también `DOCKER_USER` (tu usuario de Docker Hub) y `TAG` (la versión, por ejemplo `1.0.0`).

```bash
docker compose -f docker-compose.prod.yml up --build
```

Abre http://localhost:3000 y entra con `ADMIN_USUARIO` / `ADMIN_CONTRASENA`. Es la misma imagen que irá a Railway: en local, el backend también se llama `backend.railway.internal`.

### 2. Subirlas a Docker Hub

```bash
docker login
docker compose -f docker-compose.prod.yml build
docker compose -f docker-compose.prod.yml push
```

> En un Mac con chip Apple, construye para los servidores de Railway: `DOCKER_DEFAULT_PLATFORM=linux/amd64 docker compose -f docker-compose.prod.yml build`.

### 3. Desplegar en Railway

1. **New Project → Database → PostgreSQL.**
2. **New → Docker Image** → `TU_USUARIO/arelu-gestor-backend:1.0.0`. En *Settings*, cambia el nombre del servicio a **`backend`** y no le generes dominio. En *Variables*:

   | Variable | Valor |
   |---|---|
   | `SPRING_DATASOURCE_URL` | `jdbc:postgresql://${{Postgres.PGHOST}}:${{Postgres.PGPORT}}/${{Postgres.PGDATABASE}}` |
   | `POSTGRES_USER` | `${{Postgres.PGUSER}}` |
   | `POSTGRES_PASSWORD` | `${{Postgres.PGPASSWORD}}` |
   | `ADMIN_USUARIO`, `ADMIN_CONTRASENA`, `ADMIN_EMAIL` | el administrador |
   | `JWT_SECRETO` | uno nuevo y largo, distinto del de desarrollo |
   | `MAIL_USUARIO`, `MAIL_CONTRASENA_APLICACION` | la cuenta de Gmail |

3. **New → Docker Image** → `TU_USUARIO/arelu-gestor-frontend:1.0.0`. En *Settings → Networking → Generate Domain* (puerto `3000`). Esa es la dirección de la web.

Las migraciones de Flyway se aplican solas al arrancar el backend.

**Actualizar:** sube el `TAG` en el `.env`, repite el paso 2 y cambia la versión de la imagen en cada servicio de Railway (*Settings → Source*).

## Autenticación

La API usa **JWT** (tokens Bearer) que caducan a las 8 horas. Al arrancar con la base de datos vacía se crea un administrador con los datos `ADMIN_USUARIO`, `ADMIN_CONTRASENA` y `ADMIN_EMAIL` del `.env`.

| Rol | Puede |
|---|---|
| `ADMIN` | Todo, incluida la gestión de usuarios |
| `SUB_ADMIN` | Todo, **excepto** la gestión de usuarios |

### Probar con Swagger

1. Abre `http://localhost:8080/swagger-ui.html`.
2. Haz login en `POST /api/auth/login` y copia el `token`.
3. Pulsa **Authorize** y pega **solo el token** (sin `Bearer`).

### Recuperar la contraseña

1. `POST /api/auth/recuperar` con `{ "email": "..." }` → responde siempre **202**, exista o no el email.
2. Si el email pertenece a un usuario activo, recibe por correo un código que **caduca en 30 minutos** y **solo sirve una vez**.
3. `POST /api/auth/restablecer` con `{ "codigo": "...", "nuevaContrasena": "..." }` → **204**.

> 🔐 En la base de datos solo se guarda la **huella SHA-256** del código, nunca el código.

### Desactivar la seguridad en desarrollo

```bash
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```

En Windows (PowerShell): `.\mvnw spring-boot:run "-Dspring-boot.run.profiles=dev"`

> ⚠️ El perfil `dev` deja **toda la API abierta**. Solo para desarrollo local, nunca en un servidor.

## API

Todas las rutas, salvo el login y la recuperación de contraseña, piden el token. El cuerpo completo de cada petición está en Swagger.

Los errores siguen el formato **ProblemDetail** (RFC 9457), con el mensaje en castellano en `detail`:

| Código | Cuándo |
|---|---|
| 400 | Datos no válidos (con el error de cada campo) o una regla de negocio que no se cumple |
| 404 | Lo que se busca no existe |
| 409 | Conflicto: un nombre repetido o algo que no se puede borrar porque está en uso |

### Materia prima

| Método | Ruta | Qué hace | Respuesta |
|---|---|---|---|
| `GET` | `/api/ingredientes` | Lista los ingredientes | 200 |
| `GET` | `/api/ingredientes/{id}` | Uno | 200 · 404 |
| `POST` | `/api/ingredientes` | Crea uno, con cómo se mide (g, ml o ud) | 201 · 409 si el nombre ya existe |
| `PUT` | `/api/ingredientes/{id}` | Lo cambia. Cómo se mide solo se puede cambiar si aún no tiene compras | 200 · 400 · 404 · 409 |
| `DELETE` | `/api/ingredientes/{id}` | Lo borra, si no tiene compras | 204 · 409 si tiene compras |
| `PATCH` | `/api/ingredientes/{id}/desactivar` | Lo retira: deja de ofrecerse, pero conserva su historial | 204 · 404 |
| `PATCH` | `/api/ingredientes/{id}/activar` | Vuelve a usarlo | 204 · 404 |
| `POST` | `/api/compras` | Apunta una compra, con su tienda si se quiere | 201 · 400 · 404 |
| `GET` | `/api/compras/{id}` | Una compra | 200 · 404 |
| `GET` | `/api/ingredientes/{id}/compras` | Historial de compras de un ingrediente | 200 · 404 |
| `DELETE` | `/api/compras/{id}` | Borra una compra | 204 · 404 |
| `GET` | `/api/tiendas` | Lista las tiendas | 200 |
| `POST` | `/api/tiendas` | Crea una | 201 · 409 |

> **Precio de referencia:** para presupuestar se usa el precio por g, ml o ud **más caro de las 3 últimas compras**. Así una subida reciente se nota enseguida, pero un precio viejo no se arrastra para siempre.

### Catálogo de productos

Lo que vende el obrador. Cada producto se pide por **personas** (`PERSONAS`: una tarta para 20) o por **unidades** (`UNIDADES`: 12 galletas).

| Método | Ruta | Qué hace | Respuesta |
|---|---|---|---|
| `GET` | `/api/productos` | Lista todos, por orden alfabético | 200 |
| `POST` | `/api/productos` | Crea uno: `{ "nombre": "...", "unidadVenta": "UNIDADES" }` | 201 · 409 si el nombre ya existe |
| `PATCH` | `/api/productos/{id}` | Lo renombra: `{ "nombre": "..." }` | 200 · 400 · 404 · 409 |
| `PATCH` | `/api/productos/{id}/desactivar` | Lo retira. No se borra, para conservar el historial de pedidos | 204 · 404 |
| `PATCH` | `/api/productos/{id}/activar` | Vuelve a ofrecerlo | 204 · 404 |

> Los nombres no distinguen mayúsculas: "Tarta" y "tarta" son el mismo producto. La unidad de venta no se puede cambiar: los pedidos antiguos dejarían de tener sentido ("20 unidades" de algo que ahora va por personas).

### Configuración del presupuesto

Valores que usa la calculadora y que se cambian desde la app, sin tocar código:

| Método | Ruta | Qué hace | Respuesta |
|---|---|---|---|
| `GET` | `/api/configuracion` | Precio por hora y margen (%) | 200 |
| `PUT` | `/api/configuracion` | Cambia los dos: `{ "precioHora": 12.50, "margenPorcentaje": 35 }` | 200 · 400 |
| `GET` | `/api/conceptos-por-defecto` | Gastos que salen solos en cada presupuesto (base, luz, agua...) | 200 |
| `POST` | `/api/conceptos-por-defecto` | Crea uno: `{ "nombre": "Luz", "importe": 1.50 }` | 201 · 409 |
| `PUT` | `/api/conceptos-por-defecto/{id}` | Cambia el nombre y el importe | 200 · 404 · 409 |
| `DELETE` | `/api/conceptos-por-defecto/{id}` | Lo borra (los pedidos guardan su propia copia) | 204 · 404 |

> La configuración empieza con 10 €/h y un 30 % de margen: cámbialos con el `PUT`.

### Calculadora

| Método | Ruta | Qué hace | Respuesta |
|---|---|---|---|
| `POST` | `/api/presupuestos/calcular` | Calcula el coste y el precio sugerido. No guarda nada | 200 · 400 |

Recibe los productos con sus ingredientes, los gastos y las horas. El precio por hora y el margen son opcionales: si no vienen, se usan los de la configuración.

```
ingredientes     = Σ cantidad × precio de referencia
materiales       = ingredientes + gastos (base, luz, agua...)
mano de obra     = horas × precio por hora
coste total      = materiales + mano de obra
precio sugerido  = coste total × (100 + margen) / 100
```

> Los importes se redondean a 2 decimales en cada línea (HALF_UP) y los totales suman líneas ya redondeadas, para que lo que se ve siempre cuadre.

### Recetas

| Método | Ruta | Qué hace | Respuesta |
|---|---|---|---|
| `GET` | `/api/recetas` | Lista todas, por nombre, con sus ingredientes | 200 |
| `GET` | `/api/recetas/{id}` | Una | 200 · 404 |
| `POST` | `/api/recetas` | Crea una: nombre, producto, rendimiento e ingredientes | 201 · 400 · 409 si el nombre ya existe |
| `PUT` | `/api/recetas/{id}` | La cambia entera (sustituye sus ingredientes) | 200 · 400 · 404 · 409 |
| `DELETE` | `/api/recetas/{id}` | La borra junto con sus ingredientes | 204 · 404 |

> El **rendimiento** dice para cuántas personas o unidades sale. En la calculadora la receta se escala: si sale para 10 y el encargo es para 15, cada cantidad se multiplica por 1,5. Un ingrediente puede aparecer dos veces (el azúcar de la masa y el del frosting).

### Pedidos

| Método | Ruta | Qué hace | Respuesta |
|---|---|---|---|
| `GET` | `/api/pedidos` | Los pendientes, el más urgente primero | 200 |
| `GET` | `/api/pedidos?estado=ENTREGADO` | Los entregados (o `CANCELADO`), el más reciente primero | 200 |
| `GET` | `/api/pedidos/{id}` | Uno, con sus productos y el desglose | 200 · 404 |
| `POST` | `/api/pedidos` | Lo crea a partir del presupuesto y los datos del cliente | 201 · 400 · 404 |
| `PUT` | `/api/pedidos/{id}` | Cambia los datos, el precio final y el anticipo | 200 · 400 · 404 |
| `PATCH` | `/api/pedidos/{id}/entregar` | Lo marca como entregado: pasa a contar como venta | 204 · 400 · 404 |
| `PATCH` | `/api/pedidos/{id}/cancelar` | Lo cancela | 204 · 400 · 404 |

- Al crear un pedido, el servidor **vuelve a calcular** el presupuesto: no se fía de los importes que manda el navegador.
- El pedido guarda una **foto del desglose** (ingredientes, gastos, mano de obra y precio sugerido). Si mañana sube la harina, los pedidos de ayer no cambian.
- El **precio final** es lo que se cobra de verdad, y se puede cambiar después (sugerido 63 €, vendido a 65 €). Tiene que ser mayor que 0, y el anticipo no puede superarlo.
- Solo un pedido **pendiente** se puede entregar o cancelar, y uno **cancelado** ya no se puede cambiar.

### Ventas

| Método | Ruta | Qué hace | Respuesta |
|---|---|---|---|
| `GET` | `/api/ventas/resumen?desde=2026-12-01&hasta=2026-12-31` | Resumen de ventas entre dos fechas (las dos incluidas) | 200 · 400 si `desde` es posterior a `hasta` |

Devuelve los pedidos entregados y cancelados, lo vendido, el coste, el beneficio, el ticket medio y el desglose por mes y por producto.

> Solo cuentan los pedidos **entregados**, por su **fecha de entrega**: un pedido pendiente todavía no es una venta. Las sumas las hace PostgreSQL (`SUM`, `GROUP BY`), no Java, así que no se cargan todos los pedidos en memoria.

### Usuarios (solo `ADMIN`)

| Método | Ruta | Qué hace | Respuesta |
|---|---|---|---|
| `GET` | `/api/usuarios` | Lista los usuarios | 200 |
| `POST` | `/api/usuarios` | Crea uno, con su rol | 201 · 409 si el usuario o el email ya existen |
| `PATCH` | `/api/usuarios/{id}/desactivar` | Lo desactiva | 204 · 404 · 400 si es el último administrador activo |

## Decisiones técnicas

- **Flyway y `ddl-auto=validate`.** El esquema de la base de datos lo deciden las migraciones SQL, versionadas en git. Hibernate solo comprueba que las entidades encajan; nunca cambia tablas por su cuenta. Una migración ya aplicada no se modifica nunca: los cambios van en una nueva.
- **Las reglas también en la base de datos.** Además de validar en Java, las tablas tienen `CHECK`, `UNIQUE` (sobre `LOWER(nombre)`) y claves foráneas. Si algún día se cuela un error en el código, la base de datos no acepta datos imposibles.
- **El dinero, en `BigDecimal` y `NUMERIC`.** Nunca `double`: 0,1 + 0,2 no da 0,3 en coma flotante. Redondeo `HALF_UP` a 2 decimales, y las comparaciones con `compareTo`, no con `equals`.
- **Retirar en lugar de borrar.** Los productos y los ingredientes con historial no se borran, se retiran. Así los pedidos y las compras antiguas siguen teniendo sentido.
- **El servidor manda en los cálculos.** El navegador solo envía cantidades; los precios los calcula siempre el backend, también al crear el pedido.
- **Una foto en cada pedido.** El desglose se guarda en el propio pedido (`@Embeddable`), porque los precios de la materia prima cambian y la venta ya pasó.
- **Sin el problema N+1.** `open-in-view` desactivado y `@EntityGraph` para traer un pedido o una receta con sus líneas en una sola consulta.
- **Agregados que se protegen solos.** Un pedido o una receta solo cambia sus líneas a través de sus métodos (`anadirProducto`, `anadirIngrediente`...). La lista que devuelven es de solo lectura, así nadie se salta las reglas.
- **Errores con nombre.** Tres excepciones propias (`RecursoNoEncontrado`, `Conflicto`, `ReglaNegocio`) que un único `@RestControllerAdvice` convierte en 404, 409 y 400.
- **El reloj se inyecta.** En los pedidos y en la recuperación de contraseña, la hora sale de un `Clock` y no de `Instant.now()`, para que los tests puedan fijar el momento y no dependan del día en que se ejecutan.
- **Seguridad sin estado.** JWT firmado, contraseñas con BCrypt y códigos de recuperación de un solo uso guardados como huella SHA-256. Recuperar la contraseña responde siempre 202, para no revelar qué emails existen.
- **Mobile-first.** La pantalla se diseña primero para el móvil, que es donde se usa (en el obrador o al tomar un encargo), y después se amplía para el ordenador.

## Tests

Con PostgreSQL arrancado (`docker compose up -d`):

```bash
cd backend
./mvnw test
```

138 tests, de cuatro tipos:

| Tipo | Qué prueban | Cómo |
|---|---|---|
| Modelo | Las reglas de las entidades (el anticipo no supera el precio, solo se entrega un pedido pendiente...) | JUnit 5, sin Spring |
| Servicio | La lógica de cada caso de uso, con los repositorios simulados | Mockito |
| Controlador | Rutas, validación y códigos HTTP | `@WebMvcTest` + MockMvc |
| Repositorio e integración | Las consultas de verdad contra PostgreSQL | `@SpringBootTest`; los de repositorio van en una transacción que se deshace al terminar |

Comprobaciones del frontend:

```bash
cd frontend
npm run lint
npx tsc --noEmit
```

## Estado

✅ Funciona de principio a fin en local. Falta el despliegue.

- [x] Fase 1 · Setup (repo, Spring Boot, PostgreSQL en Docker)
- [x] Fase 2 · Materia prima y compras
- [x] Fase 3 · Usuarios y seguridad
- [x] Fase 4 · Pedidos, calculadora y ventas
  - [x] Catálogo de productos (crear, renombrar, retirar y volver a usar)
  - [x] Ajustes (precio por hora, margen y gastos por defecto)
  - [x] Calculadora de presupuestos
  - [x] Recetas
  - [x] Pedidos
  - [x] Informe de ventas por fechas
- [x] Fase 5 · Frontend (mobile-first)
- [ ] Fase 6 · Despliegue

### Próximas mejoras

- Desplegarlo en un mini PC de casa con Docker Compose (backend, frontend y base de datos) y copias de seguridad diarias.
- Enviar los correos por una API HTTP (Brevo, Resend...) si se despliega en una plataforma que bloquea el SMTP.
- Poder editar las tiendas.
- Un mensaje más claro al intentar borrar un ingrediente que está en una receta.

## Autor

Anyell Mendoza · [GitHub](https://github.com/Anismelow)
