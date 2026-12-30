# syntax=docker/dockerfile:1

FROM node:22-alpine AS deps
WORKDIR /app

COPY package.json package-lock.json .npmrc ./
COPY packages/ui/package.json ./packages/ui/package.json
COPY packages/docs/package.json ./packages/docs/package.json

RUN npm ci

FROM deps AS builder
COPY . .

RUN npm run build:ui && npm run build

FROM builder AS docs-builder
RUN npm run build-storybook --workspace=@inpsrcl/docs

FROM node:22-alpine AS web
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV BASE_PATH=/apps/inpsrcl

COPY --from=builder --chown=node:node /app/dist ./dist
COPY --from=builder --chown=node:node /app/scripts/serve-static.mjs ./scripts/serve-static.mjs

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + (process.env.BASE_PATH || '/')).then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "scripts/serve-static.mjs", "dist"]

FROM node:22-alpine AS storybook
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=6006
ENV BASE_PATH=/apps/inpsrcl-docs

COPY --from=docs-builder --chown=node:node /app/packages/docs/storybook-static ./storybook-static
COPY --from=docs-builder --chown=node:node /app/scripts/serve-static.mjs ./scripts/serve-static.mjs

USER node
EXPOSE 6006

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 6006) + (process.env.BASE_PATH || '/')).then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "scripts/serve-static.mjs", "storybook-static"]
