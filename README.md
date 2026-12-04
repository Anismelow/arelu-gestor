# Arelú · Gestor de Repostería

Aplicación web para gestionar un obrador de repostería artesanal: pedidos, ventas, compras de materia prima y cálculo del coste de cada pastel.

## Para qué sirve

Los encargos llegan por WhatsApp y las ventas se apuntan en sitios distintos, así que es difícil saber cuánto se vende cada mes o si un pastel deja beneficio. Esta aplicación lo reúne todo en un solo lugar:

- **Pedidos:** todos los encargos de pasteles, con su fecha de entrega.
- **Ventas:** qué se vendió, cuándo y por cuánto.
- **Materia prima:** cada compra queda registrada para ver cómo evolucionan los precios.
- **Calculadora:** el coste real de un pastel, más los otros gastos y el margen, para fijar un precio sin perder dinero.
- **Usuarios:** dos roles, administrador y subadministrador (con menos permisos).

## Stack

| Capa | Tecnología |
|---|---|
| Backend | Java 25 · Spring Boot 4 · Spring Data JPA |
| Base de datos | PostgreSQL · Flyway (migraciones) |
| Infraestructura | Docker · Docker Compose |
| Frontend | Next.js |

## Cómo arrancarlo

### Requisitos

- Java 25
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
   - **`ADMIN_EMAIL`**: el email del administrador inicial. Recibirá sus correos de recuperación de contraseña.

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

4. La API queda disponible en `http://localhost:8080`.

### Parar

```bash
docker compose down
```

> ⚠️ `docker compose down -v` también borra el volumen, es decir, **todos los datos** de la base de datos.

## Autenticación

La API usa **JWT** (tokens Bearer). Al arrancar con la base de datos vacía se crea un administrador con los datos `ADMIN_USUARIO`, `ADMIN_CONTRASENA` y `ADMIN_EMAIL` del `.env`.

| Rol | Puede |
|---|---|
| `ADMIN` | Todo, incluida la gestión de usuarios |
| `SUB_ADMIN` | Todo, **excepto** crear o desactivar usuarios |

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

> ⚠️ El perfil `dev` deja **toda la API abierta**. Solo para desarrollo local.

## Catálogo de productos

Lo que vende el obrador (tartas, galletas, alfajores...). Cada producto se pide por **personas** (`PERSONAS`: una tarta para 20) o por **unidades** (`UNIDADES`: 12 galletas).

| Método | Ruta | Qué hace | Respuesta |
|---|---|---|---|
| `GET` | `/api/productos` | Lista todos, por orden alfabético | 200 |
| `POST` | `/api/productos` | Crea uno: `{ "nombre": "...", "unidadVenta": "UNIDADES" }` | 201 · 409 si el nombre ya existe |
| `PATCH` | `/api/productos/{id}/desactivar` | Deja de ofrecerlo. No se borra, para conservar el historial de pedidos | 204 · 404 |

> Los nombres no distinguen mayúsculas: "Tarta" y "tarta" son el mismo producto.

## Configuración del presupuesto

Valores que usa la calculadora y que se cambian desde la app, sin tocar código:

| Método | Ruta | Qué hace | Respuesta |
|---|---|---|---|
| `GET` | `/api/configuracion` | Precio por hora y margen (%) | 200 |
| `PUT` | `/api/configuracion` | Cambia los dos: `{ "precioHora": 12.50, "margenPorcentaje": 35 }` | 200 · 400 |
| `GET` | `/api/conceptos-por-defecto` | Conceptos que salen solos en cada presupuesto (base, luz, agua...) | 200 |
| `POST` | `/api/conceptos-por-defecto` | Crea uno: `{ "nombre": "Luz", "importe": 1.50 }` | 201 · 409 |
| `PUT` | `/api/conceptos-por-defecto/{id}` | Cambia el nombre y el importe | 200 · 404 · 409 |
| `DELETE` | `/api/conceptos-por-defecto/{id}` | Lo borra (los pedidos guardan su propia copia) | 204 · 404 |

> La configuración empieza con 10 €/h y un 30 % de margen: cámbialos con el `PUT`.

## Tests

Con PostgreSQL arrancado (`docker compose up -d`):

```bash
cd backend
./mvnw test
```

## Estado

🚧 En desarrollo.

- [x] Fase 1 · Setup (repo, Spring Boot, PostgreSQL en Docker)
- [x] Fase 2 · Materia prima y compras
- [x] Fase 3 · Usuarios y seguridad
- [ ] Fase 4 · Pedidos, calculadora y ventas
  - [x] Catálogo de productos
  - [ ] Ajustes (precio por hora, margen y conceptos por defecto)
  - [ ] Calculadora de presupuestos
  - [ ] Pedidos
  - [ ] Informe de ventas por fechas
  - [ ] Recetas
- [ ] Fase 5 · Frontend
- [ ] Fase 6 · Despliegue

## Autor

Anyell Mendoza · [GitHub](https://github.com/Anismelow)