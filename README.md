# CyberX

Professional cybersecurity education and community platform: a public website, an Android
app and a staff console, all on one Supabase backend.

```
cyberx-app/
├── apps/web        Next.js website
├── apps/android    Flutter Android app
├── packages/       api-contracts, shared-types, documentation
├── supabase/       migrations, functions, templates, seed, rollback
├── docs/           architecture and operations documentation
├── scripts/        contract sync and database test harness
└── .github/        CI and gated deployment workflows
```

The staff console lives in its own repository, `cyberx-admin`, and connects to the same
Supabase project. That is the whole topology: **two repositories, three applications, one
backend.**

## Status

The foundation is implemented and verified:

- 54 tables, 118 RLS policies, triggers, functions, pgvector, storage buckets, realtime.
- Authentication, RBAC, staff MFA, audit trail, rate limiting.
- 7 Edge Functions with permission checks and contract validation.
- Website: 15 routes, 21 tests, production build clean.
- Android: 14 tests, analyzer clean, debug APK build.
- Admin: 11 routes, 18 tests, production build clean.
- Authorization suite: 48 assertions against a real Postgres, rollback verified.

Course delivery, messaging UI, labs, competitions and the AI assistant are deliberately
not built yet. The schema, policies and contracts for them exist; the interfaces do not.

## Quick start

```bash
npm install
npm run dev                                   # website on :3000

cd apps/android && flutter pub get && flutter run \
  --dart-define=SUPABASE_URL=... --dart-define=SUPABASE_ANON_KEY=...
```

Full instructions: `docs/DEVELOPMENT_SETUP.md` and `docs/ENVIRONMENT_SETUP.md`.

## Verification

```bash
npm run lint && npm run typecheck && npm test
cd apps/android && flutter analyze && flutter test
cd supabase/functions && deno test --allow-env --allow-net tests/
scripts/db/run-tests.sh
```

## Documentation

`ARCHITECTURE`, `DATABASE_SCHEMA`, `AUTHENTICATION`, `AUTHORIZATION`, `SECURITY`,
`API_CONTRACTS`, `ENVIRONMENT_SETUP`, `DEVELOPMENT_SETUP`, `DEPLOYMENT`, `TESTING`,
`STORAGE`, `REALTIME`, `ROADMAP` — all in `docs/`.

## Licence

Proprietary. All rights reserved.
