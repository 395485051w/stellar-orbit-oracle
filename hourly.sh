#!/bin/bash
# Hourly anchoring: snapshot -> anchor -> verify. Cron-ready, idempotent-ish
# (appendHistory dedupes by sha256). Logs to logs/hourly.log.
set -u
cd "$(dirname "$0")"
mkdir -p logs
{
  echo "=== $(date -u +%FT%TZ) ==="
  node snapshot.mjs && node anchor.mjs && node verify.mjs
  echo "exit=$?"
} >> logs/hourly.log 2>&1
