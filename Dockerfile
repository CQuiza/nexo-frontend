# syntax=docker/dockerfile:1.7
# Dockerfile de producción del frontend NEXO.
# Se construye una vez y se sirve para todos los tenants; el branding es runtime.

FROM node:22-alpine AS build-stage
WORKDIR /app
RUN npm install -g pnpm@11.25.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN pnpm install --frozen-lockfile

# Opcional: si el portal debe incluir documentación estática, habilitar
# additional_contexts.docs en docker-compose.prod.yml y descomentar:
# COPY --from=docs . /docs

COPY . .

ARG VITE_API_BASE_URL=""
ARG VITE_PUBLIC_ROOT_DOMAIN=""
ARG VITE_SENTRY_DSN=""
ARG VITE_SENTRY_RELEASE=""
ARG VITE_SENTRY_ENVIRONMENT=""
ARG VITE_SENTRY_TRACES_SAMPLE_RATE="0"
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_PUBLIC_ROOT_DOMAIN=$VITE_PUBLIC_ROOT_DOMAIN \
    VITE_SENTRY_DSN=$VITE_SENTRY_DSN \
    VITE_SENTRY_RELEASE=$VITE_SENTRY_RELEASE \
    VITE_SENTRY_ENVIRONMENT=$VITE_SENTRY_ENVIRONMENT \
    VITE_SENTRY_TRACES_SAMPLE_RATE=$VITE_SENTRY_TRACES_SAMPLE_RATE

RUN pnpm run build

FROM nginx:1.27-alpine
WORKDIR /usr/share/nginx/html
COPY --from=build-stage /app/dist .
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
