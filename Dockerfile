# syntax=docker/dockerfile:1
# CVE-2026-111497: pin patched Node (floating 24-alpine can serve a cached vulnerable build).
FROM node:26.14.0-alpine AS build

# Stage 1 — Build the application
RUN apk add --no-cache git ca-certificates && update-ca-certificates
# Bun <1.4.4 bundles the same vulnerable Brotli decoder.
RUN npm install -g bun@1.4.5
WORKDIR /app
ENV NODE_OPTIONS=--max-old-space-size=8192

COPY package.json bun.lock ./
RUN bun install --ci

COPY . .

RUN bun run data:download

RUN --mount=type=secret,id=NUXT_GITHUB_TOKEN \
    LAYER_GITHUB_TOKEN="$(cat /run/secrets/NUXT_GITHUB_TOKEN)" \
    bun x nuxi prepare

RUN --mount=type=secret,id=NUXT_GITHUB_TOKEN \
    LAYER_GITHUB_TOKEN="$(cat /run/secrets/NUXT_GITHUB_TOKEN)" \
    bun x nuxi build

# Stage 2 — Run the application
FROM node:26.14.0-alpine
WORKDIR /app

ENV NODE_ENV=production
ENV NITRO_PORT=8010
ENV NITRO_HOST=0.0.0.0

COPY --from=build /app/.output ./

EXPOSE 8010

CMD ["node", "server/index.mjs"]
