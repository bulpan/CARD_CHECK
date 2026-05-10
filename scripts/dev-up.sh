#!/bin/sh
set -eu

cd "$(dirname "$0")/.."

if [ ! -f .env.development ]; then
  cp .env.development.example .env.development
fi

docker compose -p card_service_dev -f docker-compose.dev.yml up -d
