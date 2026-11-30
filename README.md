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

   Genera un secreto propio para firmar los tokens JWT y ponlo en `JWT_SECRETO`:

   ```bash
   openssl rand -base64 32
   ```

   En Windows (PowerShell):

   ```powershell
   $bytes = New-Object byte[] 32; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes); [Convert]::ToBase64String($bytes)
   ```

### Parar

```bash
docker compose down
```

> ⚠️ `docker compose down -v` también borra el volumen, es decir, **todos los datos** de la base de datos.

## Autenticación

La API usa **JWT** (tokens Bearer). Al arrancar con la base de datos vacía se crea un administrador con los datos `ADMIN_USUARIO` y `ADMIN_CONTRASENA` del `.env`.

| Rol | Puede |
|---|---|
| `ADMIN` | Todo, incluida la gestión de usuarios |
| `SUB_ADMIN` | Todo, **excepto** crear o desactivar usuarios |

### Probar con Swagger

1. Abre `http://localhost:8080/swagger-ui.html`.
2. Haz login en `POST /api/auth/login` y copia el `token`.
3. Pulsa **Authorize** y pega **solo el token** (sin `Bearer`).

### Desactivar la seguridad en desarrollo

```bash
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```

En Windows (PowerShell): `.\mvnw spring-boot:run "-Dspring-boot.run.profiles=dev"`

> ⚠️ El perfil `dev` deja **toda la API abierta**. Solo para desarrollo local.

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
- [ ] Fase 4 · Pedidos
- [ ] Fase 5 · Ventas
- [ ] Fase 6 · Calculadora de costes
- [ ] Fase 7 · Frontend
- [ ] Fase 8 · Despliegue

## Autor

Anyell Mendoza · [GitHub](https://github.com/Anismelow)