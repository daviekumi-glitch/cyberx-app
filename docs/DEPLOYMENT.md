# Deployment

## Order of operations

1. Backend (migrations, then functions, then secrets).
2. Website.
3. Admin console.
4. Android app.

## Backend

The live project for this repository is **`CyberX`**, ref **`hqtzuyockfzbfiwaqhab`**
(region `eu-west-1`, Postgres 17.12). Its schema was applied through the Supabase
connector during the foundation phase, so `list_migrations` shows 17 entries whose
versions differ from the filenames in `supabase/migrations/`. The SQL is identical;
only the recorded timestamps differ. From now on use the CLI path below so the
history stays in step with the files.

```bash
supabase link --project-ref hqtzuyockfzbfiwaqhab
supabase db push
supabase secrets set ALLOWED_ORIGINS="https://<web>,https://<admin>" ...
supabase functions deploy me account entitlements admin-users notifications ai-gateway
supabase functions deploy payment-webhook --no-verify-jwt
```

Migrations are forward-only. Take a backup or confirm PITR before pushing, and keep the
inverse script for the change in the same pull request.

If you cannot use the CLI on a machine (no route to the database port), the functions
can also be deployed through the bundled single-file builds:

```bash
scripts/dev/build-functions.sh          # writes supabase/functions/.dist/*.js
```

Each `.dist/<fn>.js` is a self-contained `Deno.serve` handler with `npm:` specifiers
left for the runtime to resolve. Deploy `payment-webhook` with JWT verification off;
the other six keep it on.

## Website (Vercel)

Live on project `cyberx-web` (`prj_tOWD3EGpstY1aiXYhtXKTw3k2ke6`), team
`daviekumi-4004s-projects`:

- Root directory: `apps/web`.
- Framework preset: Next.js. Output: `.next` (left to the preset).
- Install command: `npm ci` — resolves the root `package-lock.json` for the whole
  workspace, so it must stay run from the repository root, which Vercel does
  automatically when the root directory is a workspace package.
- Build command: `npm run build --workspace @cyberx/web`.
- Environment: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
  `NEXT_PUBLIC_SITE_URL`.
- Production URL: <https://cyberx-web-six.vercel.app>.
- Domain: point `cyberx.example` at the deployment, then update both
  `NEXT_PUBLIC_SITE_URL` and the Supabase redirect URLs — `NEXT_PUBLIC_SITE_URL`
  is baked in at build time and produces the signup-confirmation and
  password-reset links, so a stale value sends real users to `localhost`.

## Admin (separate host)

`apps/admin` deploys independently, on project `cyberx-admin`
(`prj_tEcmXLNgMZvg9lrKqAfuGvR1ipdE`):

- Root directory: `apps/admin`; install command `npm ci`; framework preset Next.js.
- Build command: `npm run build --workspace @cyberx/admin`.
- Start: `npm run start --workspace @cyberx/admin` (port 3001) if running outside Vercel.
- Environment: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
  `NEXT_PUBLIC_SITE_URL` (the *public site* URL, not the console's own).
- Production URL: <https://cyberx-admin.vercel.app>.
- Never set a service-role key here.
- Protect the host with an allow-list or SSO if your infrastructure supports it; the app
  already requires staff + MFA.
- Add the admin origin to `ALLOWED_ORIGINS` so Edge Functions accept its calls.

## Android (Play Console)

```bash
flutter build appbundle --release \
  --dart-define=SUPABASE_URL=... \
  --dart-define=SUPABASE_ANON_KEY=... \
  --dart-define=SITE_URL=https://cyberx.example
```

Create `android/key.properties` with the upload keystore (never commit it), then upload
the AAB to the internal track, promote to closed testing, then production.

## GitHub Actions

The workflows live in `.github/workflows/` and run on push and pull request. Deploy
workflows are `workflow_dispatch` only and require an approval-gated environment; no
pipeline deploys to production automatically.

| Workflow | Repository | Trigger | Does |
| --- | --- | --- | --- |
| `web-ci.yml` | cyberx-app | push, PR | install, lint, typecheck, test, build, contract check |
| `android-ci.yml` | cyberx-app | push, PR | analyze, test, debug APK build |
| `backend-ci.yml` | cyberx-app | push, PR | migrations + 48 RLS assertions on Postgres 15 + pgvector, Deno function tests |
| `security.yml` | cyberx-app | push, PR, weekly | dependency audit, secret scan, client-bundle key check |
| `deploy.yml` | cyberx-app | manual, environment-gated | staging or production deploy |
| `web-ci.yml` | both Next.js apps | push, PR | install, contract check, lint, typecheck, test, two production builds |

Nothing deploys to production automatically. The `production` environment requires a
reviewer approval configured in GitHub.

## Rollback

- Web and admin: redeploy the previous build (Vercel keeps every deployment).
- Android: halt the staged rollout in Play Console.
- Backend: restore from backup/PITR, or apply the reviewed inverse migration.
