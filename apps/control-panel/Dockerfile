# syntax=docker/dockerfile:1

# Control-panel image. Build from the repo root:
#   docker build -f apps/control-panel/Dockerfile -t control-panel .

ARG NODE_VERSION=22

FROM node:${NODE_VERSION}-alpine AS deps
WORKDIR /repo
COPY package.json package-lock.json* ./
COPY packages/config/package.json packages/config/
COPY apps/sample-service/package.json apps/sample-service/
COPY apps/control-panel/package.json apps/control-panel/
RUN npm ci --workspace=@auto-ci-cd/control-panel

FROM node:${NODE_VERSION}-alpine AS build
WORKDIR /repo
RUN apk add --no-cache openssl
COPY --from=deps /repo/node_modules ./node_modules
COPY package.json ./
COPY apps/control-panel ./apps/control-panel
WORKDIR /repo/apps/control-panel
RUN npx prisma generate && npm run build

FROM node:${NODE_VERSION}-alpine AS runtime
WORKDIR /app
RUN apk add --no-cache openssl
ENV NODE_ENV=production \
    PORT=3001 \
    HOSTNAME=0.0.0.0
COPY --from=build --chown=65532:65532 /repo/apps/control-panel/.next/standalone ./
COPY --from=build --chown=65532:65532 /repo/apps/control-panel/.next/static ./.next/static
COPY --from=build --chown=65532:65532 /repo/apps/control-panel/public ./public
COPY --from=build --chown=65532:65532 /repo/apps/control-panel/prisma ./prisma
USER 65532:65532
EXPOSE 3001
CMD ["node", "server.js"]
