#!/usr/bin/env bash
# Tests supabase/migrations/*.sql on a throwaway local Postgres (no Supabase account needed).
# Needs a running Postgres whose connection comes from the usual PG* env vars (PGHOST, PGPORT, PGUSER, ...).
set -euo pipefail
cd "$(dirname "$0")/.."
DB="beenthere_test_$$"
createdb "$DB"
trap 'dropdb --if-exists "$DB"' EXIT
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f supabase/local-test/shim.sql
for f in supabase/migrations/*.sql; do psql -v ON_ERROR_STOP=1 -q -d "$DB" -f "$f"; done
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f supabase/local-test/rls.test.sql
