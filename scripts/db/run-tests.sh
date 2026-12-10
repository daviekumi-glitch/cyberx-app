#!/usr/bin/env bash
# Applies every migration to a throwaway database, seeds fixtures and runs the
# authorization suite.
#
#   scripts/db/run-tests.sh                 # local Postgres via `su postgres`
#   PGHOST=localhost PGUSER=postgres PGPASSWORD=... scripts/db/run-tests.sh
#
set -euo pipefail

DB="${1:-cyberx_test}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

if [ -n "${PGHOST:-}" ]; then
  psql_admin() { psql -v ON_ERROR_STOP=1 -q "$@"; }
  recreate() {
    psql -v ON_ERROR_STOP=1 -q -d postgres -c "drop database if exists $DB" >/dev/null
    psql -v ON_ERROR_STOP=1 -q -d postgres -c "create database $DB" >/dev/null
  }
else
  psql_admin() { su postgres -c "psql -v ON_ERROR_STOP=1 -q $*"; }
  recreate() {
    su postgres -c "dropdb --if-exists $DB"
    su postgres -c "createdb $DB"
  }
fi

run_file() {
  if [ -n "${PGHOST:-}" ]; then
    psql -v ON_ERROR_STOP=1 -q -d "$DB" -f "$1"
  else
    su postgres -c "psql -v ON_ERROR_STOP=1 -q -d $DB -f $1"
  fi
}

query() {
  if [ -n "${PGHOST:-}" ]; then
    psql -tA -d "$DB" -c "$1"
  else
    su postgres -c "psql -tA -d $DB -c \"$1\""
  fi
}

# Runs one suite and fails the whole script if psql aborts. The old version piped
# psql into grep, which hid mid-suite errors: a broken assertion looked like a pass.
run_suite() {
  local file="$1" label="$2" marker="$3" out
  if [ -n "${PGHOST:-}" ]; then
    out=$(psql -v ON_ERROR_STOP=1 -q -d "$DB" -f "$file" 2>&1) || {
      echo "$out" | grep -E "PASS|FAIL|ERROR" || true
      echo "==> $label FAILED"
      exit 1
    }
  else
    out=$(su postgres -c "psql -v ON_ERROR_STOP=1 -q -d $DB -f $file" 2>&1) || {
      echo "$out" | grep -E "PASS|FAIL|ERROR" || true
      echo "==> $label FAILED"
      exit 1
    }
  fi
  echo "$out" | grep -E "PASS|FAIL|SUITE" || true

  # psql exits 0 even when a COPY-less script stops early, so also require the
  # suite to have reached its final marker. Without this a truncated run looks green.
  if [ -n "$marker" ] && ! grep -q "$marker" <<<"$out"; then
    echo "==> $label did not reach '$marker'; treating as failure"
    exit 1
  fi
  echo "==> $label: $(grep -c 'PASS' <<<"$out") assertions passing"
}

echo "==> recreating database $DB"
recreate

echo "==> harness"
run_file "$ROOT/scripts/db/harness.sql"

echo "==> migrations"
for f in "$ROOT"/supabase/migrations/*.sql; do
  echo "    $(basename "$f")"
  run_file "$f"
done

echo "==> reference seed"
if [ -f "$ROOT/supabase/seed.sql" ]; then
  run_file "$ROOT/supabase/seed.sql"
fi

echo "==> fixtures"
run_file "$ROOT/scripts/db/fixtures.sql"

echo "==> authorization suite"
run_suite "$ROOT/scripts/db/test-rls.sql" "authorization suite" "RLS SUITE COMPLETE"

echo "==> academy suite"
run_suite "$ROOT/scripts/db/test-academy.sql" "academy suite" "ACADEMY SUITE COMPLETE"

echo "==> policies installed: $(query "select count(*) from pg_policies where schemaname='public'")"
echo "==> tables: $(query "select count(*) from pg_tables where schemaname='public'")"

echo "==> rollback"
run_file "$ROOT/supabase/rollback/0001_drop_foundation.sql" >/dev/null 2>&1
echo "==> tables after rollback: $(query "select count(*) from pg_tables where schemaname='public'")"
echo "==> enum types after rollback: $(query "select count(*) from pg_type t join pg_namespace n on n.oid=t.typnamespace where n.nspname='public' and t.typtype='e'")"
