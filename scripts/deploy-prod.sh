#!/bin/sh
set -eu

cd "$(dirname "$0")/.."

export CARD_SERVICE_ENV_FILE="${CARD_SERVICE_ENV_FILE:-.env}"

if [ ! -f "$CARD_SERVICE_ENV_FILE" ]; then
  echo "Missing env file: $CARD_SERVICE_ENV_FILE" >&2
  exit 1
fi

echo "Creating production DB backup..."
./scripts/backup-prod-db.sh

echo "Building production image..."
docker compose -p card_service -f docker-compose.prod.yml build web

echo "Deploying production containers..."
docker compose -p card_service -f docker-compose.prod.yml up -d db
docker compose -p card_service -f docker-compose.prod.yml up -d --no-deps --force-recreate web
docker compose -p card_service -f docker-compose.prod.yml ps
