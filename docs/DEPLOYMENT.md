# Deployment

## Order of operations

1. Backend (migrations, then functions, then secrets).
2. Website.
3. Admin console.
4. Android app.

## Backend

```bash
supabase link --project-ref <ref>
supabase db push
supabase secrets set ALLOWED_ORIGINS="https://<web>,https://<admin>" ...
supabase functions deploy me account entitlements admin-users notifications ai-gateway
supabase functions deploy payment-webhook --no-verify-jwt
```

Migrations are forward-only. Take a backup or confirm PITR before pushing, and keep the
inverse script for the change in the same pull request.

## Website (Vercel)

- Root directory: repository root.
- Build command: `npm run build --workspace @cyberx/web`.
- Output: `.next` (handled by the Vercel Next.js preset).
- Environment: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
  `NEXT_PUBLIC_SITE_URL`.
- Domain: point `cyberx.example` at the deployment, then add
  `https://cyberx.example/auth/callback` to Supabase redirect URLs.

## Admin (separate host)

- `apps/admin` deploys independently of the website, for example to `admin.cyberx.example`.
  Create a second Vercel project on the same repository:
  - Root directory: repository root.
  - Build command: `npm run build:admin`; start: `npm run start --workspace @cyberx/admin`.
  - Environment: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
    `NEXT_PUBLIC_SITE_URL`.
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
