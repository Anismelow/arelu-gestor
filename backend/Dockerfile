# ---------- 1. Compilar: imagen grande, con Maven y el JDK ----------
FROM maven:3.9-eclipse-temurin-25 AS build
WORKDIR /app

# Primero solo el pom: mientras no cambie, Docker reutiliza las dependencias
# ya descargadas aunque cambies el código.
COPY pom.xml .
RUN mvn -B dependency:go-offline

COPY src ./src
# Sin tests: los de integración necesitan una base de datos, y aquí no la hay.
RUN mvn -B package -DskipTests

# ---------- 2. Ejecutar: imagen pequeña, solo con Java y el jar ----------
FROM eclipse-temurin:25-jre
WORKDIR /app

# Nunca como root: si alguien entra en la app, no entra en el contenedor como administrador
RUN useradd --system --no-create-home arelu
USER arelu

COPY --from=build /app/target/arelu-gestor-*.jar app.jar

EXPOSE 8080
# MaxRAMPercentage: Java usa el 75 % de la memoria que le da Railway, no la de la máquina entera
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]
