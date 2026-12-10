# API contracts

## Source of truth

`packages/api-contracts/src/index.ts` defines every request and response shape with Zod.
It is copied into:

- `supabase/functions/_shared/contracts.ts` (edge runtime, `npm:zod` specifier)
- `apps/admin` imports `@cyberx/api-contracts` directly (no copy to drift)

`node scripts/sync-contracts.mjs --check` fails CI when a copy drifts.

## Conventions

- Version: `API_VERSION = "2026-12-01"`, embedded in the contract file.
- Transport: HTTPS JSON only. Supabase REST is used directly for row-level reads and
  writes; Edge Functions are used for trusted operations.
- Authentication: `Authorization: Bearer <supabase access token>`.
- Errors:

```json
{ "error": { "code": "forbidden", "message": "Staff access only", "details": [] }, "request_id": "..." }
```

- Codes: `bad_request`, `unauthorized`, `forbidden`, `not_found`, `conflict`,
  `validation_failed`, `rate_limited`, `not_configured`, `method_not_allowed`,
  `internal_error`.
- Internal errors return a generic message; details stay in server logs.
- Pagination: `limit` (1-100, default 25) and `offset` (>= 0). Responses use
  `{ items, total, limit, offset }`.
- Filtering and sorting: query parameters on the specific endpoint; documented per
  function below.
- Rate limits return `429` with `details.reset_at`.

## Edge Functions

| Function | Method | Auth | Permission | Purpose |
| --- | --- | --- | --- | --- |
| `me` | GET, PATCH | user | none | Read or update own profile and settings |
| `account` | POST | user | none | Deactivate account and start the deletion workflow |
| `entitlements` | GET | user | none | Resolve subscription entitlement server-side |
| `admin-users` | GET, POST | staff + aal2 | `users.read` / `roles.manage` / `users.manage` | List accounts, change roles, suspend |
| `notifications` | POST | staff + aal2 | `notifications.send` | Broadcast in-app notifications |
| `ai-gateway` | POST | user | premium or staff | AI request with entitlement and rate limit |
| `payment-webhook` | POST | Stripe signature | n/a | Idempotent billing events |

## Direct table access

Reads and simple writes use PostgREST with RLS. Examples:

```ts
const { data } = await supabase
  .from("course_enrollments")
  .select("id, progress_percent, courses!inner(title)")
  .eq("user_id", user.id);
```

Clients cannot write: `user_roles`, `subscriptions`, `payment_transactions`,
`payment_webhooks`, `audit_logs`, `moderation_actions`, `lab_attempts`,
`challenge_submissions`, `notifications` (insert), or any `app_private` table.

## Academy read models

Two Postgres functions expose the catalog without widening row level security:

`public.course_catalog()` returns one row per published course with its category,
section/lesson/preview counts and duration. Contract: `courseCatalogItemSchema`.

`public.course_outline(p_course_slug text)` returns one row per lesson with section
and lesson titles, positions, type, duration, `is_preview` and `is_locked`. It never
returns `content_md`; lesson bodies stay behind `can_view_lesson()`. Contract:
`courseOutlineRowSchema`.

Both are `security definer` with a pinned `search_path`, restricted to
`status = 'published' and deleted_at is null`, and granted only to `anon` and
`authenticated`. `is_locked` is computed per caller, so the same outline is correct
for a visitor, an enrolled member and staff.

Writes stay on PostgREST with RLS: `course_enrollments` (own row only) and
`lesson_progress` (own row only). `enrollRequestSchema` and
`lessonProgressRequestSchema` validate those writes before they reach the database.

## Adding an endpoint

1. Add the schema to `packages/api-contracts/src/index.ts`.
2. Run `node scripts/sync-contracts.mjs` and commit both copies.
3. Implement the function under `supabase/functions/<name>/index.ts` using `_shared`
   helpers.
4. Add unit tests and, if it touches data, an RLS assertion.
5. Document it in this file.
