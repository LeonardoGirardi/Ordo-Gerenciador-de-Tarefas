# syntax=docker/dockerfile:1

###############################################################################
# Base: pinned minor version so an image rebuild cannot silently change Node.
###############################################################################
FROM node:22.14-alpine AS base
WORKDIR /app
ENV NODE_ENV=production
# dumb-init reaps zombies and forwards SIGTERM, which Node does not do as PID 1.
RUN apk add --no-cache dumb-init

###############################################################################
# Dependencies: cached separately from source, so editing a .ts file does not
# reinstall node_modules.
###############################################################################
FROM base AS deps
COPY package.json package-lock.json* ./
RUN --mount=type=cache,target=/root/.npm,sharing=locked \
    npm ci --include=dev

###############################################################################
# Build: typecheck and emit JavaScript.
###############################################################################
FROM deps AS build
COPY tsconfig.json tsconfig.build.json ./
COPY scripts ./scripts
COPY src ./src
RUN npm run build

###############################################################################
# Test: used by `docker compose run --rm backend-test`, never shipped.
###############################################################################
FROM build AS test
ENV NODE_ENV=test
COPY vitest.config.ts eslint.config.mjs ./
COPY tests ./tests
CMD ["npm", "test"]

###############################################################################
# Production dependencies only: no typescript, no vitest in the final image.
###############################################################################
FROM base AS prod-deps
COPY package.json package-lock.json* ./
RUN --mount=type=cache,target=/root/.npm,sharing=locked \
    npm ci --omit=dev

###############################################################################
# Runtime: distroless-style minimal layer running as an unprivileged user.
###############################################################################
FROM base AS runtime

# `node` (uid 1000) ships with the image; running as root would let a container
# escape become a host-level problem.
USER node

COPY --chown=node:node --from=prod-deps /app/node_modules ./node_modules
COPY --chown=node:node --from=build /app/dist ./dist
COPY --chown=node:node package.json ./

EXPOSE 3000

# Hits the readiness probe, so an unhealthy database marks the container
# unhealthy instead of letting it accept traffic it cannot serve.
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/server.js"]

###############################################################################
# Dev: source is bind-mounted by compose.dev.yaml and tsx reloads on change.
###############################################################################
FROM deps AS dev
ENV NODE_ENV=development
EXPOSE 3000
CMD ["npm", "run", "dev"]
