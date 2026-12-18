# ---------- 1. Dependencias: solo cambian si cambia el package-lock ----------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ---------- 2. Compilar ----------
FROM node:22-alpine AS build
WORKDIR /app

# Next.js guarda el destino del proxy /api en el build, no al arrancar.
# Por defecto, la dirección privada del backend en Railway.
ARG BACKEND_URL=http://backend.railway.internal:8080
ENV BACKEND_URL=$BACKEND_URL
ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---------- 3. Ejecutar: solo el servidor standalone, sin node_modules completos ----------
FROM node:22-alpine
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# El usuario node ya viene en la imagen: nunca como root
USER node

COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static

EXPOSE 3000
CMD ["node", "server.js"]
