# Etapa 1: compilación de la aplicación React/Vite
FROM node:22-alpine AS builder
WORKDIR /app

COPY package*.json ./
# El proyecto combina Vite 8 con un plugin que aún declara peer-dependencies
# hasta Vite 6; el lockfile existente se instala con el modo compatible.
RUN npm ci --legacy-peer-deps

COPY . .
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY
RUN npm run build

# Etapa 2: servidor Node que sirve el frontend y protege la clave de Groq
FROM node:22-alpine
WORKDIR /app
COPY --from=builder /app/package*.json ./
RUN npm ci --omit=dev --legacy-peer-deps
COPY --from=builder /app/server ./server
COPY --from=builder /app/dist ./dist
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ENV SUPABASE_URL=$VITE_SUPABASE_URL
ENV SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY
ENV PORT=80
EXPOSE 80
CMD ["node", "server/index.js"]
