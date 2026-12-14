#!/usr/bin/env bash
# Migrate and load Saleor's own sample catalog (populatedb), plus the admin user.
# Idempotent: skips populatedb when products already exist.
set -euo pipefail
COMPOSE="docker compose -f docker/compose.yml"

# Migrations run in the compose "migrate" service before api and worker start.
count=$($COMPOSE exec -T db psql -U saleor -d saleor -At -c "select count(*) from product_product" 2>/dev/null || echo 0)
if [ "${count:-0}" -gt 0 ]; then
  echo "catalog already seeded ($count products)"
else
  # --createsuperuser: admin@example.com / admin (test-only credentials)
  $COMPOSE exec -T api python manage.py populatedb --createsuperuser
fi
# Dashboard and storefront origins may call the API from the browser.
echo "seed done"
