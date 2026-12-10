# Testing

## What runs today

| Suite | Command | Result |
| --- | --- | --- |
| Web unit and component tests | `npm test --workspace @cyberx/web` | 29 passing |
| Web type check | `npm run typecheck --workspace @cyberx/web` | clean |
| Web lint | `npm run lint --workspace @cyberx/web` | clean |
| Web production build | `npm run build --workspace @cyberx/web` | 16 routes |
| Flutter analyzer | `cd apps/android && flutter analyze` | clean |
| Flutter tests | `cd apps/android && flutter test` | 14 passing |
| Android debug APK | `flutter build apk --debug` | built: `app-debug.apk` (174 MB, debug) |
| Edge Function tests | `scripts/dev/deno-test.sh` (or `cd supabase/functions && deno test --allow-env --allow-net tests/`) | 24 passing |
| Edge Function type check | `deno check <function>/index.ts` | clean for all 7 |
| Database migrations | `scripts/db/run-tests.sh` | apply cleanly on Postgres 15 |
| RLS and authorization | `scripts/db/run-tests.sh` | 52 assertions passing, 118 policies |
| Academy read models | `scripts/db/run-tests.sh` | 14 assertions passing |
| Dependency audit | `npm audit --audit-level=high` | 0 vulnerabilities |
| Migration rollback | `psql -f supabase/rollback/0001_drop_foundation.sql` | 0 tables, 0 enum types left |
| Staff console tests | `npm test --workspace @cyberx/admin` | 22 passing |
| Staff console build | `npm run build --workspace @cyberx/admin` | 11 routes |
| Staff console guard | served build + `curl` on every route | all protected routes 307 to /login |

## What the authorization suite proves

- Anonymous callers cannot read profiles, messages or drafts.
- Members cannot read private profiles, other members' settings, subscriptions or audit logs.
- Members cannot spoof `author_id` or `sender_id`.
- Followers-only posts are visible to followers; secret groups stay hidden.
- Enrolled students see enrolled lessons; others see previews only.
- Reaction counters and course progress are recalculated by the database.
- Storage uploads are confined to the caller's own folder.
- Lab flags are not in any client-visible table, and `app_private` is unreachable.
- Audit rows cannot be updated or deleted.
- The last super administrator cannot be removed.
- Staff roles cannot be self-assigned.

## What is not covered yet

- End-to-end browser tests against a running Supabase project (needs a project and
  seeded users).
- Android instrumentation tests.
- Payment webhook replay against a Stripe test account.

These are the next testing milestones; none of them is faked in the UI today.

## Adding a policy test

1. Add fixtures to `scripts/db/fixtures.sql`.
2. Add an assertion with `tests.expect('name', condition)`.
3. Run `scripts/db/run-tests.sh` and confirm the count increases.
