#!/usr/bin/env bash
# Build and start the official Saleor storefront (pinned commit) against the local API.
# The build needs the API: codegen reads the schema from it and Next.js prerenders pages.
set -euo pipefail
STOREFRONT_REF="${STOREFRONT_REF:-61673d282c988ac92ec9a3a2bb55b9588017e41d}"
DIR=".sut/storefront"
PORT="${STOREFRONT_PORT:-3000}"

if [ ! -d "$DIR/.git" ]; then
  # The CI cache may have restored .next already, so init in place instead of cloning.
  mkdir -p "$DIR"
  git -C "$DIR" init --quiet
  git -C "$DIR" remote add origin https://github.com/saleor/storefront.git
fi
git -C "$DIR" fetch --quiet --depth 1 origin "$STOREFRONT_REF"
git -C "$DIR" checkout --quiet --force FETCH_HEAD

cat > "$DIR/.env.local" <<ENV
NEXT_PUBLIC_SALEOR_API_URL=${SALEOR_API_URL:-http://localhost:8000/graphql/}
NEXT_PUBLIC_STOREFRONT_URL=http://localhost:${PORT}
NEXT_PUBLIC_DEFAULT_CHANNEL=${SALEOR_CHANNEL:-default-channel}
CONTENT_PROVIDER=code
NEXT_TELEMETRY_DISABLED=1
ENV

cd "$DIR"
PNPM="npx --yes pnpm@10.28.1"
[ -d node_modules ] || $PNPM install --frozen-lockfile
if [ ! -f .next/BUILD_ID ] || [ "${REBUILD:-0}" = "1" ]; then
  $PNPM build
fi
if [ "${START:-1}" = "1" ]; then
  PORT=$PORT $PNPM start
fi
