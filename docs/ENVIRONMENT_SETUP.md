# Environment setup

## Supabase project

1. Create one project. Both repositories use it; never create a second one for admin.
2. Note the project URL and the publishable (anon) key.
3. Run the migrations:

```bash
supabase link --project-ref <ref>
supabase db push          # applies supabase/migrations
```

4. Apply storage and realtime objects: they are part of the migrations.
5. Set Edge Function secrets:

```bash
supabase secrets set \
  ALLOWED_ORIGINS="https://your-web-domain,https://admin.your-domain" \
  AI_API_KEY="..." \
  AI_MODEL="claude-sonnet-4-5" \
  STRIPE_SECRET_KEY="..." \
  STRIPE_WEBHOOK_SECRET="..."
```

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are injected by the platform; never copy
them into a repository.

6. Deploy functions:

```bash
supabase functions deploy me account entitlements admin-users notifications ai-gateway
supabase functions deploy payment-webhook --no-verify-jwt
```

## Website (`apps/web`)

```bash
cp apps/web/.env.example apps/web/.env.local
npm install
npm run dev
```

| Variable | Required | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | Publishable key |
| `NEXT_PUBLIC_SITE_URL` | yes | Used for auth redirects |
| `NEXT_PUBLIC_SENTRY_DSN` | no | Error monitoring hook |

## Android (`apps/android`)

```bash
flutter pub get
flutter run \
  --dart-define=SUPABASE_URL=https://<ref>.supabase.co \
  --dart-define=SUPABASE_ANON_KEY=<publishable-key> \
  --dart-define=SITE_URL=https://your-web-domain
```

Without the defines the app shows a configuration error screen by design.

## Staff console (`apps/admin`)

```bash
cp .env.example .env.local
npm install
npm run dev     # http://localhost:3001
```

## Environment separation

Keep three Supabase projects (development, staging, production) or three clearly
separated schemas. Each host has its own variables; staging never points at production.

## Validation

Both web apps validate their environment on first use and throw a readable error listing
the missing keys. The Android app validates at startup and refuses to run.
