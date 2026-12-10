# Auth email templates

Custom HTML for Supabase Auth emails, matching the CyberX design tokens. The public
website and the admin console share these because they share one Supabase project.

| File | Supabase template | Used for |
| --- | --- | --- |
| `confirmation.html` | Confirm signup | Email verification after registration |
| `recovery.html` | Reset password | Password recovery links |
| `invite.html` | Invite user | Staff invitation (admin console) |
| `magic_link.html` | Magic link | Reserved; matches the `/auth/confirm` route |

Templates use Supabase's Go-template variables (`{{ .Email }}`, `{{ .ConfirmationURL }}`).
The links resolve through the project's configured redirect URLs, which must include
`<site-url>/auth/callback` for both applications.

## Local development

`supabase/config.toml` points each template at these files, so `supabase start` uses them
automatically:

```toml
[auth.email.template.confirmation]
subject = "Confirm your CyberX email"
content_path = "./supabase/templates/confirmation.html"
```

## Hosted project

The CLI does not push email templates for every version. Copy each file into
Dashboard → Authentication → Email Templates, or upgrade the CLI and run
`supabase config push`. Keep the subject lines in `config.toml` as the source of truth.
