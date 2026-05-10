#!/bin/sh
set -eu

cd "$(dirname "$0")/.."

export CARD_SERVICE_ENV_FILE="${CARD_SERVICE_ENV_FILE:-.env}"
backup_dir="${BACKUP_DIR:-backups/prod-db}"
timestamp="$(date +%Y%m%d_%H%M%S)"
backup_file="${backup_dir}/card_service_${timestamp}.sql"

mkdir -p "$backup_dir"

docker compose -p card_service -f docker-compose.prod.yml exec -T db \
  pg_dump -U card_user -d card_service --clean --if-exists > "$backup_file"

gzip -f "$backup_file"
echo "${backup_file}.gz"
