# Architecture

CyberX is one product delivered by three applications over one shared backend.

```
cyberx-app/                      cyberx-admin/
├── apps/web        (Next.js)    └── Next.js staff console
├── apps/android    (Flutter)
├── packages/        shared contracts and types
└── supabase/        authoritative backend
        │
        └────────► Supabase project (Auth, Postgres, Storage, Realtime, Edge Functions, pgvector)
                        ▲
                        └──────── cyberx-admin connects to the same project
```

## Repositories

| Repository | Owns | Deploys independently |
| --- | --- | --- |
| `cyberx-app` | Public website, Android app, database migrations, Edge Functions, shared packages | Vercel (web), Play Console (Android), Supabase (backend) |
| `cyberx-admin` | Staff console | Its own host, e.g. `admin.cyberx.example` |

There is no third repository and no second Supabase project. Migrations are only
authored in `cyberx-app/supabase/migrations`.

## Applications

### Website (`apps/web`)

Next.js App Router, server components for data reads, server actions for authentication
and profile writes, TanStack Query for client-side caching where it helps. It talks to
Supabase with the publishable key and the user's cookie session, so RLS applies.

### Android (`apps/android`)

Flutter with Riverpod for state, GoRouter for navigation, Dio for Edge Function calls,
and `flutter_secure_storage` for the Supabase session. It never holds a service-role key.
Configuration arrives through `--dart-define`, and a missing configuration renders an
explicit error screen instead of a fake app.

### Admin (`cyberx-admin`)

Next.js staff console. Middleware requires a session, the staff layout re-checks role and
`aal2` on every request, and each page declares the permission it needs. Privileged writes
are performed by Edge Functions; the admin app has no service-role key at all.

## Backend

Supabase Postgres is the single source of truth:

- **Auth**: email/password with confirmation, recovery, TOTP MFA for staff.
- **RLS**: every exposed table has policies; helpers are `security definer` to avoid recursion.
- **Storage**: six buckets, private by default, path-scoped policies.
- **Realtime**: messaging, notifications and community tables, authorized by RLS.
- **Edge Functions**: trusted operations (staff management, account deletion, entitlements,
  notifications, AI gateway, payment webhooks).
- **pgvector**: knowledge chunks with an ivfflat index for future retrieval.

## Contracts

`packages/api-contracts/src/index.ts` is the single authoritative definition of request
and response shapes, generated into the edge runtime and the admin repo by
`scripts/sync-contracts.mjs`. CI fails on drift.

## Design decisions

1. **Server-side authorization everywhere.** UI hiding is never the control.
2. **One write path per operation.** Edge Functions own privileged writes; clients own
   their own rows through RLS.
3. **No fake integrations.** Modules that are not built are labelled as such.
4. **Boring, proven dependencies.** Next 15, React 19, Flutter stable, no experimental flags.
5. **Migrations are code.** Reviewed, ordered, with a tested rollback.
