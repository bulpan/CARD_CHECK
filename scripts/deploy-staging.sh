#!/bin/sh
set -eu

cd "$(dirname "$0")/.."

if [ ! -f .env.staging ]; then
  cp .env.staging.example .env.staging
fi

export CARD_SERVICE_STAGE_ENV_FILE="${CARD_SERVICE_STAGE_ENV_FILE:-.env.staging}"
docker compose -p card_service_stage -f docker-compose.staging.yml up -d --build
docker compose -p card_service_stage -f docker-compose.staging.yml ps
