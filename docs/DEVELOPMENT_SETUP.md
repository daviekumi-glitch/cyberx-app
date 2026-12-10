# Development setup

## Prerequisites

| Tool | Version used |
| --- | --- |
| Node.js | 24.x (>= 20 supported) |
| npm | 10.x |
| Flutter | 3.50.x (Dart 3.14) |
| Deno | 2.x (Edge Functions and their tests) |
| Supabase CLI | latest |
| Postgres | 15+ with pgvector for local policy tests |

## Repository layout

```
apps/web          Next.js public website      (:3000)
apps/admin        Next.js staff console       (:3001)
apps/android      Flutter Android app
packages/         api-contracts, shared-types, documentation
supabase/         migrations, functions, templates, seed.sql, rollback
scripts/          contract sync, database test harness
docs/             this documentation
```

## Install and run

```bash
npm install                       # installs web, admin and packages
npm run dev:web                   # website on :3000
npm run dev:admin                 # staff console on :3001
npm run build                     # production build, web then admin
npm run lint && npm run typecheck && npm test    # both apps

cd apps/android
flutter pub get
dart run build_runner build --delete-conflicting-outputs   # Freezed models
flutter analyze && flutter test
```

## Database without a cloud project

The policy suite needs a real Postgres, not a mock:

```bash
# requires a local Postgres superuser and pgvector installed
scripts/db/run-tests.sh
```

The script creates a throwaway database, applies a Supabase-compatible harness
(`auth` and `storage` shims, `anon`/`authenticated`/`service_role` roles, a realtime
publication), runs every migration, seeds fixtures, executes 48 authorization assertions
and prints the installed policy count.

## Contracts workflow

```bash
node scripts/sync-contracts.mjs            # after editing packages/api-contracts
node scripts/sync-contracts.mjs --check    # what CI runs
```

## Android build

```bash
flutter build apk --debug \
  --dart-define=SUPABASE_URL=https://<ref>.supabase.co \
  --dart-define=SUPABASE_ANON_KEY=<publishable-key>
```

Release builds require a keystore; see `docs/DEPLOYMENT.md`.

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `Invalid environment configuration` | missing `NEXT_PUBLIC_*` | copy `.env.example` and fill it |
| Android shows "Configuration required" | build without `--dart-define` | rebuild with the defines |
| `schema "extensions" does not exist` | non-Supabase Postgres | the migration creates it; ensure you run migrations in order |
| `operator does not exist: extensions.vector <=>` | function search_path missing extensions | keep `search_path = public, extensions` in vector functions |
| Auth redirect lands on `/login?error=session_expired` | redirect URL not allow-listed | add it in Supabase Auth URL configuration |
| `permission denied for table ...` | a client role is writing a server-only table | move the write into an Edge Function |
