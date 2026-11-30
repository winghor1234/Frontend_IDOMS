FROM oven/bun:1-slim AS builder
WORKDIR /app

ENV NODE_ENV=production

COPY package.json bun.lock ./

# Retry install: under multi-arch QEMU emulation, extracting native-binary
# tarballs (e.g. @biomejs/cli-linux-arm64) can flakily fail. Re-running
# re-downloads the truncated tarball and resumes from the cache mount.
RUN --mount=type=cache,target=/root/.bun/install/cache \
  for i in 1 2 3; do \
  bun install --frozen-lockfile && exit 0; \
  echo "bun install failed (attempt $i), retrying..."; \
  sleep 5; \
  done; \
  echo "bun install failed after 3 attempts" >&2; exit 1

COPY . .

COPY .env.prod .env

# ENV VITE_API_BASE_URL="https://api.hankha.la"

RUN bun run build

FROM nginx:alpine AS runtime

# Lets the image entrypoint derive cluster DNS into $NGINX_LOCAL_RESOLVERS,
# which the conf template's `resolver` directive needs (request-time DNS).
ENV NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1

# Rendered by the nginx image entrypoint (envsubst on *.template) → conf.d/.
COPY docker/nginx-spa-default.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q --spider http://127.0.0.1/ || exit 1
