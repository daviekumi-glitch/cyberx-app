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
| AI usage | Feature flag, entitlement check, and a Postgres-backed rate limit |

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
