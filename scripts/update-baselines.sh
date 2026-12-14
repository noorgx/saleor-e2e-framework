#!/usr/bin/env bash
# Visual baselines are Linux renders, made in the official Playwright image so fonts
# match CI. Host networking: the container sees the stack on localhost, as CI does
# (Docker Desktop: Settings > Resources > Network > enable host networking).
set -euo pipefail
PW_VERSION=$(node -p "require('@playwright/test/package.json').version")
docker run --rm --ipc=host --network host \
  -v "$(pwd):/work" -w /work \
  "mcr.microsoft.com/playwright:v${PW_VERSION}-noble" \
  bash -c "npx playwright test --project=setup --project=visual --update-snapshots --reporter=list"
