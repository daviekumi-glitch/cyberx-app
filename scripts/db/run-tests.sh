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
# A failing assertion raises inside psql, so the exit status is the signal. The
# previous version piped through `grep ... || true`, which turned a failing
# suite into a green pipeline. Capture the output, surface PASS/FAIL lines, then
# fail the script unless psql exited 0 *and* the suite printed its end marker.
suite_out="$ROOT/.rls-suite.out"
if [ -n "${PGHOST:-}" ]; then
  set +e
  psql -v ON_ERROR_STOP=1 -q -d "$DB" -f "$ROOT/scripts/db/test-rls.sql" >"$suite_out" 2>&1
  suite_status=$?
  set -e
else
  set +e
  su postgres -c "psql -v ON_ERROR_STOP=1 -q -d $DB -f $ROOT/scripts/db/test-rls.sql" >"$suite_out" 2>&1
  suite_status=$?
  set -e
fi

grep -E "PASS:|FAIL:|SUITE" "$suite_out" || true

if [ "$suite_status" -ne 0 ] || ! grep -q "RLS SUITE COMPLETE" "$suite_out"; then
  echo "==> AUTHORIZATION SUITE FAILED (psql exit $suite_status)"
  rm -f "$suite_out"
  exit 1
fi
echo "==> authorization suite: $(grep -c 'PASS:' "$suite_out") assertions passing"
rm -f "$suite_out"

echo "==> policies installed: $(query "select count(*) from pg_policies where schemaname='public'")"
echo "==> tables: $(query "select count(*) from pg_tables where schemaname='public'")"

echo "==> rollback"
run_file "$ROOT/supabase/rollback/0001_drop_foundation.sql" >/dev/null 2>&1
echo "==> tables after rollback: $(query "select count(*) from pg_tables where schemaname='public'")"
echo "==> enum types after rollback: $(query "select count(*) from pg_type t join pg_namespace n on n.oid=t.typnamespace where n.nspname='public' and t.typtype='e'")"
