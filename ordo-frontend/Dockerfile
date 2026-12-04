# syntax=docker/dockerfile:1

###############################################################################
# Dependencies
###############################################################################
FROM node:22.14-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN --mount=type=cache,target=/root/.npm,sharing=locked \
    npm ci

###############################################################################
# Build: produces the static bundle.
###############################################################################
FROM deps AS build
WORKDIR /app
COPY . .
RUN npm run build -- --configuration production

###############################################################################
# Test: Chromium for headless Karma. Test-only, never part of the runtime.
###############################################################################
FROM deps AS test
WORKDIR /app
RUN apk add --no-cache chromium
ENV CHROME_BIN=/usr/bin/chromium-browser
COPY . .
CMD ["npm", "test"]

###############################################################################
# Runtime: nginx serving static files. No Node, no npm, nothing to exploit.
###############################################################################
FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime

# This image already runs as uid 101 and listens on 8080, so no root is
# involved at any point.
COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY nginx/security-headers.inc /etc/nginx/security-headers.inc
COPY --from=build /app/dist/ordo-frontend/browser /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
    CMD ["/bin/sh", "-c", "wget -qO- http://127.0.0.1:8080/index.html > /dev/null || exit 1"]

###############################################################################
# Dev: the Angular dev server, with source bind-mounted by compose.dev.yaml.
###############################################################################
FROM deps AS dev
EXPOSE 4200
CMD ["npm", "start", "--", "--host", "0.0.0.0", "--poll", "1000", "--proxy-config", "proxy.conf.docker.json"]
