FROM node:24-bookworm-slim AS base
WORKDIR /app
RUN npm install -g pnpm@10.33.2
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile
COPY apps/ apps/
ENV NEXT_TELEMETRY_DISABLED=1
FROM base AS production
ENV API_URL=http://api:4000
RUN pnpm build
COPY data/ data/
ENV NODE_ENV=production
