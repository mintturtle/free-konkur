#!/usr/bin/env bash
set -euo pipefail
# Use tracked sources only. Include the CI-built Next.js output without build caches.
{
  git ls-files -z -- apps data/questions data/passages data/question.schema.json \
    package.json pnpm-lock.yaml pnpm-workspace.yaml deploy/Dockerfile.runtime compose.production.yaml
  find apps/web/.next \( -path apps/web/.next/cache -o -path apps/web/.next/dev \) -prune -o -type f -print0
} | tar --null --no-recursion --owner=0 --group=0 -czf "$1" -T -
