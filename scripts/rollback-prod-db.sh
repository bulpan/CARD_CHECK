#!/bin/sh
set -eu

cd "$(dirname "$0")/.."

if [ "$#" -ne 1 ]; then
  echo "Usage: $0 backups/prod-db/card_service_YYYYMMDD_HHMMSS.sql.gz" >&2
  exit 1
fi

export CARD_SERVICE_ENV_FILE="${CARD_SERVICE_ENV_FILE:-.env}"
backup_file="$1"

if [ ! -f "$backup_file" ]; then
  echo "Backup file not found: $backup_file" >&2
  exit 1
fi

gzip -dc "$backup_file" | docker compose -p card_service -f docker-compose.prod.yml exec -T db \
  psql -U card_user -d card_service
