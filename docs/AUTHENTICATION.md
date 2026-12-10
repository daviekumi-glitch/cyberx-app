# Authentication

Supabase Auth is the only identity provider. No passwords are stored in application
tables.

## Public flows (website and Android)

| Flow | Implementation |
| --- | --- |
| Registration | `signUp` with email confirmation; `display_name` and optional `username` go into user metadata |
| Email verification | `/auth/callback` exchanges the PKCE code; `/auth/confirm` supports token-hash links |
| Login | `signInWithPassword`; failures return a generic message so accounts cannot be enumerated |
| Logout | `signOut` clears the session cookie (web) or secure storage (Android) |
| Password recovery | `resetPasswordForEmail` with a redirect to `/auth/callback?next=/reset-password` |
| Password reset | `updateUser({ password })` in an authenticated recovery session |
| Session management | Rotating refresh tokens; middleware refreshes on every request |
| Profile creation | `app_private.handle_new_user` trigger creates profile, settings, notification preferences and the `member` role |
| Account deletion | `account` Edge Function: deactivate immediately, revoke sessions, purge after 30 days |

## Staff authentication (admin)

1. Password sign-in through the same Supabase project.
2. `evaluateStaffGate` requires `is_staff` and `aal2`.
3. A staff account without an enrolled factor is sent to `/mfa/enroll`; with a factor but
   no verified session, to `/mfa`.
4. `admin-users` and other staff functions call `requireStaffMfa`, which rejects
   `aal1` tokens with 403.

Staff accounts cannot be created through signup. The database trigger
`app_private.guard_role_assignment` refuses to grant a staff role unless the actor has
`roles.manage`, and `guard_last_super_admin` prevents removing the final super
administrator.

## OAuth readiness

No OAuth provider is enabled, so no button exists. To add one: enable the provider in
Supabase, add its redirect URL, and add a button that calls
`signInWithOAuth({ provider })`. The callback route already handles the code exchange.

## Session storage

- Web: `@supabase/ssr` HTTP-only cookies, refreshed in middleware.
- Android: `SecureLocalStorage` backed by Android Keystore encryption.

## Configuration

```
Supabase → Authentication → URL configuration
  Site URL:               https://your-web-domain
  Redirect URLs:          https://your-web-domain/auth/callback
                          https://your-web-domain/reset-password
  Email confirmations:    on
  Refresh token rotation: on
```
