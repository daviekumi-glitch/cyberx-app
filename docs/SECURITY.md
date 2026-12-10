# Security

## Principles

1. The database is the authority. Every table has RLS; the service-role key never leaves
   the server.
2. Least privilege for staff, with a second factor and an audit trail.
3. Secrets live in Supabase project settings or the host's encrypted environment, never
   in the repository.
4. Fail closed: a missing configuration produces an explicit error, not an open door.

## What is protected, and how

| Asset | Control |
| --- | --- |
| Private profiles | `profiles_select` policy; private rows visible only to the owner and `users.read` |
| Messages | `is_conversation_member` policy on conversations, messages and attachments |
| Secret groups | `can_view_group` requires membership for non-public visibility |
| Lab and challenge flags | Stored in `app_private`; client roles have no schema privileges |
| Payment records | No client write grants; webhook function verifies the Stripe signature |
| Audit log | Append-only trigger, no client INSERT/UPDATE/DELETE, readable with `audit.read` |
| Storage | Path-scoped policies; private buckets; size and MIME limits per bucket |
| Staff operations | `requireStaffMfa` (aal2) plus permission check plus audit entry |
| Profile self-writes | Column-level grants: members may not write `created_at`, `updated_at` or `deleted_at` |
| Account deletion | `deleted_at` is one-way for the owner; a trigger blocks self-reactivation |
| AI usage | Feature flag, entitlement check, and a Postgres-backed rate limit |

## Staff console: defence in depth

The staff console (`apps/admin`) does not rely on a single check:

1. Edge middleware refuses anonymous sessions and tokens without a staff role claim.
2. The page guard re-reads the role from Postgres and requires the exact permission,
   failing closed if roles cannot be read.
3. Edge Functions re-check staff status, `aal2` and permission, and reject escalation.
4. RLS still governs every row the console can read.

Staff roles can only be changed by a super administrator, checked in `admin-users`.
Navigation is filtered for clarity only; deleting the filter does not grant access.

## Dependency and pipeline integrity

`npm audit` runs in CI at `--audit-level=high` and is currently clean. Two things were
previously wrong here and are fixed:

- The authorization suite piped `psql` through `grep ... || true`, so a failing
  assertion still produced a green pipeline. It now requires exit status 0 and the
  suite's end marker.
- Workflows were parked outside `.github/workflows/`; they now run.

## Self-service write surface (fixed)

Members could previously write server-owned `profiles` columns through a blanket table
grant. That allowed forging `created_at` and, more seriously, clearing `deleted_at` on a
deleted account, which the account-deletion function relies on to keep the account
deactivated. `20261210100000_harden_client_writes.sql` replaces the grant with a
column-level grant and adds a trigger that refuses owner-initiated reactivation. Covered
by four assertions in `scripts/db/test-rls.sql`.

## Rate limiting

`public.consume_rate_limit(key, limit, window)` is a fixed-window limiter in Postgres,
executable only by the service role. Current budgets: account deletion 5/hour, staff
listing 120/minute, notifications 20/hour, AI 20/hour per user.

## Headers

Both web apps send `X-Content-Type-Options`, `X-Frame-Options: DENY`,
`Referrer-Policy`, `Permissions-Policy` and HSTS. The admin app also sends
`X-Robots-Tag: noindex`.

## Secrets

| Secret | Where it belongs |
| --- | --- |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Edge Function environment only |
| `AI_API_KEY` | Supabase Edge Function environment |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Supabase Edge Function environment |
| `NEXT_PUBLIC_*` | Build environment of each web app (public by definition) |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` (Android) | `--dart-define` at build time or CI secrets |

CI includes a secret scan and a check that no service-role key appears in a client
bundle.

## Known limitations

- Email and push delivery are not wired to a provider yet; in-app notifications are.
- The admin console does not expose destructive actions yet; the APIs exist and are audited.
- Lab environments are not provisioned; the schema and scoring path exist.

## Reporting

Security issues should go to the maintainers privately. Do not open a public issue.
