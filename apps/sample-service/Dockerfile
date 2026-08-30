# syntax=docker/dockerfile:1

# Multi-stage build: deps -> build -> lean distroless runtime (non-root).
# Build from the repo root so the npm workspace lockfile stays consistent:
#   docker build -f apps/sample-service/Dockerfile -t sample-service .

ARG NODE_VERSION=22

# ── deps: install everything needed to compile ──────────────────────────────
FROM node:${NODE_VERSION}-alpine AS deps
WORKDIR /repo
COPY package.json package-lock.json* tsconfig.json ./
COPY packages/config/package.json packages/config/
COPY apps/sample-service/package.json apps/sample-service/
COPY apps/control-panel/package.json apps/control-panel/
RUN npm ci --workspace=@auto-ci-cd/sample-service

# ── build: compile TypeScript with dev dependencies present ─────────────────
FROM node:${NODE_VERSION}-alpine AS build
WORKDIR /repo
COPY --from=deps /repo/node_modules ./node_modules
COPY package.json tsconfig.json ./
COPY packages/config ./packages/config
COPY apps/sample-service ./apps/sample-service
WORKDIR /repo/apps/sample-service
RUN npm run build

# ── prod-deps: install ONLY production dependencies for the runtime image ───
FROM node:${NODE_VERSION}-alpine AS prod-deps
WORKDIR /repo
COPY package.json package-lock.json* ./
COPY packages/config/package.json packages/config/
COPY apps/sample-service/package.json apps/sample-service/
COPY apps/control-panel/package.json apps/control-panel/
RUN npm ci --omit=dev --workspace=@auto-ci-cd/sample-service

# ── runtime: distroless, non-root, no shell, no package manager ─────────────
FROM gcr.io/distroless/nodejs22-debian12:nonroot AS runtime
WORKDIR /app

ARG APP_VERSION=dev
ARG GIT_SHA=unknown
ENV NODE_ENV=production \
    PORT=3000 \
    APP_VERSION=${APP_VERSION} \
    GIT_SHA=${GIT_SHA}

COPY --from=prod-deps --chown=65532:65532 /repo/node_modules ./node_modules
COPY --from=build --chown=65532:65532 /repo/apps/sample-service/dist ./dist
COPY --from=build --chown=65532:65532 /repo/apps/sample-service/package.json ./package.json

USER 65532:65532
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD ["/nodejs/bin/node", "-e", "fetch('http://127.0.0.1:3000/healthz').then((r)=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]

CMD ["dist/server.js"]
