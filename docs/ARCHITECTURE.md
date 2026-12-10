# Architecture

CyberX is one product delivered by three applications over one shared backend.

```
cyberx-app/
├── apps/web        Next.js public site
├── apps/admin      Next.js staff console
├── apps/android    Flutter Android app
├── packages/       shared contracts and types
└── supabase/       authoritative backend
        │
        └────────► Supabase project (Auth, Postgres, Storage, Realtime, Edge Functions, pgvector)
```

## One repository, three applications

The platform is built here as **one repository with three applications over one
shared backend**. `apps/admin` is a separate deployment with its own hostname,
environment and build; it is not a route inside the public website.

| Application | Directory | Deploys to | Port (dev) |
| --- | --- | --- | --- |
| Public website | `apps/web` | Vercel | 3000 |
| Staff console | `apps/admin` | Its own host, e.g. `admin.cyberx.example` | 3001 |
| Android app | `apps/android` | Play Console | — |
| Backend | `supabase/` | The one Supabase project | — |

There is exactly one Supabase project. Migrations are only authored in
`supabase/migrations`, and the staff console connects to the same project as the
website and the Android app. Admin and web are deployed independently even though
they share a repository, so an admin release never redeploys the public site.

### Why one repository rather than two

The earlier plan called for a second repository (`cyberx-admin`). It is supplied
here as `apps/admin` because:

- **Contracts stay in one place.** `packages/api-contracts` is imported directly by
  both Next.js applications, so a schema change breaks the admin build immediately
  instead of drifting until someone syncs a copy.
- **One install, one dependency graph.** A single `npm ci`, one lockfile and one
  audit report cover both consoles, so a vulnerable dependency can never survive
  in only one of them.
- **Independent deployment is preserved.** The two apps have separate builds,
  origins, environment variables, hosts and CI jobs. Nothing about co-location
  forces co-deployment.

The trade-off is a larger repository and a slightly slower `npm install` for admin
work. For a foundation being built by one team, contract accuracy is worth more than
a split checkout.

### Repository boundaries that still hold

Exactly one Supabase project, one set of migrations, and no business logic duplicated
between the public site and the console: both call the same Edge Functions and the
same RLS-protected tables. Where the console needs a privileged operation it calls an
Edge Function; it holds no service-role key.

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

### Staff console (`apps/admin`)

Next.js staff console. There are three independent layers, and all three run on the
server:

1. **Edge middleware** (`src/middleware.ts`) rejects anonymous traffic, refuses tokens
   without a staff role claim, and sends any session below `aal2` to `/mfa`.
2. **Page guard** (`requireStaffSession(permission)` in `src/lib/require-staff.ts`)
   re-reads roles from Postgres with the staff member's own session and requires the
   exact permission before a page renders.
3. **Backend** — Edge Functions re-check staff status, `aal2` and permissions, and RLS
   restricts what the session can read or write even if a call is made directly.

Hiding a navigation entry is never the control: `navFor()` is presentation only, and
removing every permission still renders "access denied", not a broken shell. The
console holds no service-role key.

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
