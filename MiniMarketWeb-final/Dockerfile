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

# Etapa 2: servidor web liviano para producción
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
