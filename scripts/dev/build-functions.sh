#!/usr/bin/env bash
# Bundles each Edge Function into a single self-contained file.
#
# Why this exists: the reviewed sources share code through `../_shared/*.ts`
# (plus `./search.ts` inside admin-users), and `Deno.serve` needs every module
# present at deploy time. `supabase functions deploy` handles that itself by
# uploading the whole folder, but the Supabase connector's `create_edge_function`
# / `update_edge_function` take one `body` string per function. Bundling keeps the
# hosted functions byte-for-byte equivalent to the sources in this repo.
#
# `npm:` specifiers are left external on purpose: the Deno edge runtime resolves
# them natively, and vendoring them here would freeze transitive updates.
#
#   scripts/dev/build-functions.sh            # write to supabase/functions/.dist
#   scripts/dev/build-functions.sh /tmp/out   # write elsewhere
#
# The .dist directory is gitignored: it is a build artifact, not source.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
FN_DIR="$ROOT/supabase/functions"
OUT_DIR="${1:-$FN_DIR/.dist}"

FUNCTIONS=(me account admin-users entitlements notifications ai-gateway payment-webhook)

if ! command -v npx >/dev/null 2>&1; then
  echo "npx is not available; run this from a checkout with node installed." >&2
  exit 2
fi

mkdir -p "$OUT_DIR"

for fn in "${FUNCTIONS[@]}"; do
  src="$FN_DIR/$fn/index.ts"
  if [ ! -f "$src" ]; then
    echo "missing source for $fn: $src" >&2
    exit 1
  fi

  npx esbuild "$src" \
    --bundle \
    --format=esm \
    --platform=neutral \
    --target=es2022 \
    --external:'npm:*' \
    --minify \
    --outfile="$OUT_DIR/$fn.js" \
    --log-level=error

  printf '%-18s %6s bytes\n' "$fn" "$(wc -c <"$OUT_DIR/$fn.js")"
done

echo "==> bundles written to $OUT_DIR"
