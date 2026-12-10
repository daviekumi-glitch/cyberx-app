# Roadmap

## Foundation (this release)

- [x] Two repositories, three applications, one Supabase project
- [x] 54-table schema with 118 RLS policies, triggers, functions, pgvector
- [x] Authentication: register, verify, login, logout, recovery, reset, deletion workflow
- [x] RBAC with staff MFA, audit trail, privilege-escalation guards
- [x] Edge Functions: me, account, entitlements, admin-users, notifications, ai-gateway, payment-webhook
- [x] Storage buckets and policies, realtime publication
- [x] Shared design system with dark and light themes
- [x] Website: landing, auth flows, onboarding, dashboard, profile, settings, error states
- [x] Android: splash, auth, onboarding, shell, dashboard, profile, settings
- [x] Staff console (`apps/admin`): login, TOTP enroll/challenge, overview, working user
      search and role management, readable audit log, labelled placeholders
- [x] CI for both repositories, security checks, migration and RLS tests
- [x] Documentation set

## Phase 2: Academy delivery

- Course catalogue and detail pages on web and Android
- Lesson player with video provider integration
- Enrollment and progress sync across devices
- Instructor authoring screens in the staff console

## Phase 3: Community and messaging

- Feed, groups, comments, reactions UI
- Direct and group messaging with realtime
- Moderation console with action dialogs and appeals
- Push notifications (FCM) and email delivery

## Phase 4: Labs and competitions

- Lab provisioning and flag validation through an isolated runner
- Competition scoring, leaderboards, writeups
- Premium entitlement gates on labs and competitions

## Phase 5: AI assistant

- Knowledge ingestion pipeline with embeddings
- Retrieval-augmented answers in web and Android
- Usage budgets and per-plan limits

## Phase 6: Certifications and mentorship

- Assessments and certificate issuance
- Mentor matching and session scheduling
- Public profiles with verified skills

## Deliberate deferrals

| Item | Why |
| --- | --- |
| OAuth providers | No credentials configured; architecture is ready |
| Payments checkout UI | Needs Stripe products and webhook secret |
| Media processing | Needs a worker and storage budget |
| Full-text search | Postgres `tsvector` planned once content exists |

Nothing in this list is presented as working today.
