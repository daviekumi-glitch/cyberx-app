#!/usr/bin/env bash
# Runs the Edge Function test suite.
#
# Normally `deno test` resolves `jsr:@std/assert` from jsr.io. On a network that
# cannot reach jsr.io that import fails and no test runs at all. This wrapper
# retries with a local import map pointing at an offline stand-in
# (`scripts/dev/assert-shim.ts`) so a restricted network is never mistaken for a
# passing suite.
#
#   scripts/dev/deno-test.sh
#
# Exit codes: 0 pass, 1 tests failed, 2 toolchain problem.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
FN_DIR="$ROOT/supabase/functions"

if ! command -v deno >/dev/null 2>&1; then
  echo "deno is not installed; install it before running this." >&2
  exit 2
fi

cd "$FN_DIR"

echo "==> deno test (jsr.io)"
if out=$(deno test --allow-env --allow-net tests/ 2>&1); then
  printf '%s\n' "$out"
  exit 0
fi

if grep -q "JSR package manifest" <<<"$out"; then
  echo "    jsr.io is unreachable; retrying with the offline assert stand-in" >&2
  map_dir="$(mktemp -d)"
  trap 'rm -rf "$map_dir"' EXIT
  cat >"$map_dir/import_map.json" <<JSON
{
  "imports": {
    "jsr:@std/assert@1.0.8": "file://$ROOT/scripts/dev/assert-shim.ts"
  }
}
JSON
  deno test --allow-env --allow-net --import-map="$map_dir/import_map.json" tests/
  exit $?
fi

# Any other failure is a real test failure: show it and fail loudly.
printf '%s\n' "$out"
echo "==> Edge Function tests FAILED" >&2
exit 1
