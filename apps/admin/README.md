# CyberX staff console (`apps/admin`)

Staff-only administration console for the CyberX platform. It connects to the same
Supabase project as the public website and the Android app, and it is deployed
separately from both.

## What works today

| Screen | Route | Permission | State |
| --- | --- | --- | --- |
| Staff sign in | `/login` | — | Live |
| TOTP enrollment and challenge | `/mfa` | staff role | Live |
| Overview | `/dashboard` | `audit.read` | Live, real counts |
| Users | `/users` | `users.read` | Live: search, roles, suspend/restore |
| Audit log | `/audit` | `audit.read` | Live, read-only, paginated |
| Access denied | `/access-denied` | — | Live |
| Courses | `/courses` | `courses.manage` | Placeholder, clearly labelled |
| Moderation | `/moderation` | `moderation.read` | Placeholder, clearly labelled |
| System settings | `/settings` | `settings.manage` | Placeholder, clearly labelled |

Placeholders never render invented data. Each states what exists in the backend and
what is still missing.

## Security model

Three independent layers, all on the server:

1. **Edge middleware** (`src/middleware.ts`) rejects anonymous requests and tokens
   without a staff role claim, and redirects any session below `aal2` to `/mfa`.
2. **Page guard** (`src/lib/require-staff.ts`) re-reads roles and permissions from
   Postgres using the staff member's own session, then requires the exact permission
   for the page. It fails closed if the role list cannot be read.
3. **Backend** — `admin-users` and the other Edge Functions re-check staff status,
   `aal2` and permissions, refuse privilege escalation, and write audit entries. RLS
   applies to every read the console makes.

The console holds **no service-role key**. Privileged writes always go through an Edge
Function with the staff member's own access token.

Privilege escalation guards worth knowing:

- Staff roles (`moderator`, `administrator`, `super_administrator`) can only be
  changed by a super administrator, enforced in `admin-users`, not just hidden in the UI.
- You cannot suspend your own account; the backend refuses it.
- Role changes and suspensions require a written reason and land in `audit_logs`,
  which ordinary users cannot modify or delete.

## Develop

```bash
cp apps/admin/.env.example apps/admin/.env.local   # fill in project URL and publishable key
npm install
npm run dev:admin                                  # http://localhost:3001
```

You need a staff account to get past `/login`: a user with one of the three staff roles
and an enrolled TOTP factor. On a fresh project, grant the first role with SQL:

```sql
insert into public.user_roles (user_id, role_id)
select '<your-auth-user-id>', id from public.roles where key = 'super_administrator'
on conflict do nothing;
```

Then sign in; the console will walk you through TOTP enrollment at `/mfa`.

## Verify

```bash
npm run lint     --workspace @cyberx/admin
npm run typecheck --workspace @cyberx/admin
npm test         --workspace @cyberx/admin    # 22 tests
npm run build:admin
```

## Deploy

Independent Vercel project, same repository:

- Root directory: repository root
- Build command: `npm run build:admin`
- Start command: `npm run start --workspace @cyberx/admin`
- Environment: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`
- Add the admin origin to the `ALLOWED_ORIGINS` Edge Function secret so the console may call
  the trusted functions.

Do not set `SUPABASE_SERVICE_ROLE_KEY` in this application.
