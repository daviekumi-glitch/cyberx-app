# Implementation checklist

Tracks the foundation against the definition of done. Every line below was verified in
this session unless it is explicitly marked otherwise.

Legend: **Done** verified here · **Blocked** needs a human or an external credential ·
**Not started** deliberately deferred.

## Repository and application topology

| Item | State | Evidence |
| --- | --- | --- |
| One repository, three applications, one shared backend | Done | `apps/web`, `apps/admin`, `apps/android`, `supabase/` |
| Public website exists | Done | 16 routes, production build clean |
| Staff console exists as its own deployment | Done | `apps/admin`, 11 routes, port 3001, separate build target |
| Android application exists | Done (review only) | `apps/android`, 14 tests unchanged; no Flutter toolchain here |
| All three use the same Supabase project | Done | one `NEXT_PUBLIC_SUPABASE_URL`; no second project referenced |
| Independent deployment for the console | Done | `cyberx-admin` Vercel project on root `apps/admin`; see `docs/DEPLOYMENT.md` |

## Backend

| Item | State | Evidence |
| --- | --- | --- |
| Migrations apply cleanly | Done | 15 migrations on PostgreSQL 16 + pgvector |
| Schema matches the plan | Done | 54 tables, UUID keys, timestamps, constraints |
| RLS on every exposed table | Done | assertion + 118 policies installed |
| RLS tested across roles | Done | 52 authorization assertions |
| Academy read models | Done | 14 academy assertions |
| Rollback works | Done | 0 tables, 0 enums after rollback |
| Rate limiting | Done | `public.consume_rate_limit`, service-role only |
| Edge Functions typecheck and test | Done | 7 functions, 21 tests |
| Migrations applied to a hosted project | Done | 17 migrations on `hqtzuyockfzbfiwaqhab` (eu-west-1, Postgres 17.12); 54 tables, 118 policies, RLS on every table |
| Edge Functions deployed | Done | all 7 `ACTIVE`; `payment-webhook` is the only one with `verify_jwt` off |

## Authentication and authorization

| Item | State | Evidence |
| --- | --- | --- |
| Email register, verify, login, logout, recovery, reset | Done (code) | server actions + `/auth/callback`; needs a project to exercise end to end |
| Profile creation and updates | Done | signup trigger; verified against real Postgres |
| Seven roles and RBAC | Done | `roles`, `permissions`, `role_permissions`, `user_roles` |
| Server-side authorization on every privileged path | Done | Edge Functions + RLS + console guards |
| Staff MFA enforced | Done | `requireStaffMfa` (AAL2) and the console's `/mfa` gate |
| Privilege escalation blocked | Done | staff roles only changeable by a super administrator; member cannot self-assign |
| Client cannot write server-owned profile columns | Done | fixed this session; 4 assertions |

## Applications

| Item | State | Evidence |
| --- | --- | --- |
| Website builds and tests | Done | 29 tests, lint, typecheck, build |
| Staff console builds and tests | Done | 22 tests, lint, typecheck, build, live redirect check |
| Android builds and tests | **Not verified** | Flutter is not installed in this environment |
| Shared design system | Done | identical token set in `apps/web` and `apps/admin` |
| Dark and light themes | Done | persistent cookie + local storage, both apps |
| Error, loading and empty states | Done | `error.tsx`, `loading.tsx`, `EmptyState` in both apps |
| Placeholders labelled, no fabricated data | Done | `ModulePlaceholder` states what exists and what does not |

## Security and engineering

| Item | State | Evidence |
| --- | --- | --- |
| No secrets committed | Done | secret scan job passes; only `.env.example` files |
| Service-role key absent from clients | Done | scan covers web, admin and Android sources |
| Dependency vulnerabilities | Done | `npm audit` reports 0 (was 2 critical, 2 high) |
| CI runs on GitHub | Done | 5/5 checks green on PR #1 |
| CI fails on a broken RLS assertion | Done | proven by deliberately breaking an assertion |
| CI fails when a suite stops early | Done | end-marker check, proven the same way |
| No automatic production deploy | Done | `deploy.yml` is manual and environment-gated |
| Staff console indexed by search engines | Blocked (correctly) | `X-Robots-Tag: noindex` and `robots` metadata |

## Hosted backend

| Item | State | Evidence |
| --- | --- | --- |
| Supabase project | Live | `CyberX` / `hqtzuyockfzbfiwaqhab`, `eu-west-1`, free plan, all services healthy |
| Migration history | 17 applied | extensions → identity → domain schemas → RLS → storage → realtime → reference data → auth hooks → rate limits → academy surfaces → hardening |
| Schema | Live | 54 tables, 118 policies, RLS enabled on all 54 |
| Extensions | Live | `pgcrypto`, `citext`, `vector` 0.8.2 in schema `extensions` |
| Storage | Live | 6 buckets, 17 object policies |
| Realtime | Live | 8 tables published |
| Reference data | Live | 7 roles, 20 permissions, 47 role grants, 3 plans, 6 flags, 4 settings |
| Edge Functions | Live | 7 `ACTIVE`, bundled single-file builds of the reviewed TypeScript sources |
| Auth | Configured | email/password on, TOTP MFA on, `mfa_allow_low_aal` off, refresh rotation on, site URL `https://cyberx-web-six.vercel.app`, Vercel + localhost redirects allow-listed |
| Signup trigger | Verified | a test signup produced profile + settings + notification prefs + `member` role |
| Live authorization | Verified | `anon` reads 0 rows everywhere except 3 public settings; cross-user post/notification isolation holds |

## Hosted frontends

| Item | State | Evidence |
| --- | --- | --- |
| Website on Vercel | Live | `cyberx-web` → <https://cyberx-web-six.vercel.app>, Next.js preset, root `apps/web`, build READY, landing page renders |
| Staff console on Vercel | Live | `cyberx-admin` → <https://cyberx-admin.vercel.app>, root `apps/admin`, build READY, `/login` renders the staff gate |
| Frontend env vars | Set | anon/publishable key only; `NEXT_PUBLIC_SITE_URL` points at the production website so confirmation and reset links are not `localhost` |
| Edge Function CORS | Set | `ALLOWED_ORIGINS` lists the production website, the console, both project hosts and localhost |
| Auto-deploy on push | **Off** | both projects were created with `createDeployments: disabled`; deploy with `vercel deploy` or re-link the repo in project settings |

## Credentials still needed from you

1. Optional: `AI_API_KEY` (AI gateway returns 503 until set), `STRIPE_SECRET_KEY`
   and `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_SENTRY_DSN`.
2. GitHub Actions billing — every job fails to start ("recent account payments have
   failed or your spending limit needs to be increased"), so CI has not run on this
   branch. The workflows parse and the suites pass locally.
3. A Flutter toolchain to build and test the Android app.
4. Custom domains, once chosen: repoint `NEXT_PUBLIC_SITE_URL`, the Supabase site URL
   and redirect allow-list, and `ALLOWED_ORIGINS` together. Changing the site URL
   alone is not enough, and it needs a rebuild because it is inlined at build time.

## Next phase

Academy delivery is the natural next step: the catalogue, outline and lesson viewer
shipped from `main`, and the console's course authoring screen is the missing half.

Because the backend is now live and both frontends are publicly deployed, the first
job of the next phase is to exercise the paths that only exist at runtime: a real
signup and email confirmation, a staff account enrolling TOTP and hitting
`admin-users`, and a Stripe test-mode checkout reaching `payment-webhook`. The
sandbox still has no route to the hosted project (no `/functions/v1/*` access), so
these have to be driven from a real browser against the deployed URLs.
