# CyberX

Professional cybersecurity education and community platform: a public website, an Android
app and a staff console, all on one Supabase backend.

```
cyberx-app/
├── apps/web        Next.js public website      (port 3000)
├── apps/admin      Next.js staff console       (port 3001)
├── apps/android    Flutter Android app
├── packages/       api-contracts, shared-types, documentation
├── supabase/       migrations, functions, templates, seed, rollback
├── docs/           architecture and operations documentation
├── scripts/        contract sync and database test harness
└── .github/        CI and gated deployment workflows
```

That is the whole topology: **one repository, three applications, one shared backend.**
The staff console is a separate deployment with its own host and environment, not a
route inside the public site; both import the same contracts and call the same Edge
Functions.

## Status

The foundation is implemented and verified:

- 54 tables, 118 RLS policies, triggers, functions, pgvector, storage buckets, realtime.
- Authentication, RBAC, staff MFA, audit trail, rate limiting.
- 7 Edge Functions with permission checks and contract validation.
- Website: 16 routes (including the academy catalogue and lesson viewer), 29 tests, production build clean.
- Staff console: 11 routes, 22 tests, production build clean, every protected route
  redirects an unauthenticated request at the middleware.
- Android: 14 tests, analyzer clean, debug APK build.
- Authorization suite: 48 assertions against a real Postgres, rollback verified.

Course delivery, messaging UI, labs, competitions and the AI assistant are deliberately
not built yet. The schema, policies and contracts for them exist; the interfaces do not.

## Quick start

```bash
npm install
npm run dev:web       # website on :3000
npm run dev:admin     # staff console on :3001

cd apps/android && flutter pub get && flutter run \
  --dart-define=SUPABASE_URL=... --dart-define=SUPABASE_ANON_KEY=...
```

Full instructions: `docs/DEVELOPMENT_SETUP.md` and `docs/ENVIRONMENT_SETUP.md`.

## Verification

```bash
npm run lint && npm run typecheck && npm test          # web + admin
npm run build                                          # both Next.js apps
cd apps/android && flutter analyze && flutter test
cd supabase/functions && deno test --allow-env --allow-net tests/
scripts/db/run-tests.sh                                # 66 assertions + rollback
```

## Documentation

`ARCHITECTURE`, `DATABASE_SCHEMA`, `AUTHENTICATION`, `AUTHORIZATION`, `SECURITY`,
`API_CONTRACTS`, `ENVIRONMENT_SETUP`, `DEVELOPMENT_SETUP`, `DEPLOYMENT`, `TESTING`,
`STORAGE`, `REALTIME`, `ROADMAP`, plus `IMPLEMENTATION_CHECKLIST` — all in `docs/`.

## Licence

Proprietary. All rights reserved.
