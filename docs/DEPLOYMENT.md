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

- Deploy `cyberx-admin` independently, for example `admin.cyberx.example`.
- Build command: `npm run build`; start: `npm run start`.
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

The workflow files are committed under `ci/github-workflows/` because the GitHub
connection that created this repository lacks the `workflow` scope. Move them to
`.github/workflows/` with a suitably scoped token to activate them; `ci/README.md` has
the exact commands.

| Workflow | Repository | Trigger | Does |
| --- | --- | --- | --- |
| `web-ci.yml` | cyberx-app | push, PR | install, lint, typecheck, test, build, contract check |
| `android-ci.yml` | cyberx-app | push, PR | analyze, test, debug APK build |
| `backend-ci.yml` | cyberx-app | push, PR | migrations + 48 RLS assertions on Postgres 15 + pgvector, Deno function tests |
| `security.yml` | cyberx-app | push, PR, weekly | dependency audit, secret scan, client-bundle key check |
| `deploy.yml` | cyberx-app | manual, environment-gated | staging or production deploy |
| `ci.yml` | cyberx-admin | push, PR | install, lint, typecheck, test, build, contract check |
| `deploy.yml` | cyberx-admin | manual, environment-gated | staging or production deploy |

Nothing deploys to production automatically. The `production` environment requires a
reviewer approval configured in GitHub.

## Rollback

- Web and admin: redeploy the previous build (Vercel keeps every deployment).
- Android: halt the staged rollout in Play Console.
- Backend: restore from backup/PITR, or apply the reviewed inverse migration.
