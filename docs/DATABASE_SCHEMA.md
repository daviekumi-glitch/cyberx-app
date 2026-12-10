# Database schema

54 tables across nine domains, all with UUID primary keys, UTC `timestamptz`, and
row level security enabled. Migrations live in `supabase/migrations/` and are applied
in filename order.

## Identity

| Table | Purpose |
| --- | --- |
| `profiles` | Public profile per `auth.users` row, created by trigger |
| `roles`, `permissions`, `role_permissions` | RBAC catalogue |
| `user_roles` | Role assignments, with optional expiry |
| `user_settings` | Theme, language, notification preferences |
| `user_devices` | Device and push token registry |
| `user_skills` | Declared skills with level |
| `user_blocks`, `follows` | Social graph |

## Academy

`course_categories`, `courses`, `course_instructors`, `course_sections`, `lessons`,
`lesson_videos`, `course_enrollments`, `lesson_progress`.

Progress is recalculated by trigger from completed lessons, so the stored percentage
cannot drift from reality.

Two read models sit on top of these tables: `course_catalog()` for the public catalog
and `course_outline(slug)` for a course structure that is visible before enrolment.
They return titles and structure only, never lesson bodies.

## Community

`groups`, `group_members`, `group_channels`, `posts`, `post_media`, `post_reactions`,
`comments`. Reaction and comment counters are maintained by trigger, not by clients.

## Messaging

`conversations`, `conversation_members`, `messages`, `message_attachments`,
`message_receipts`. Only participants can read a conversation, enforced by policy.

## Resources, labs, competitions

`resource_categories`, `resources`, `resource_submissions`, `resource_reviews`, `labs`,
`lab_attempts`, `competitions`, `challenges`, `challenge_submissions`.

Lab and challenge flags live in the `app_private` schema (`lab_flags`,
`challenge_flags`). Client roles have no privileges on that schema, so flags cannot be
read even by a crafted query. Attempts and submissions are written only by trusted code.

## Platform operations

`notifications`, `notification_preferences`, `reports`, `moderation_actions`,
`audit_logs`, `feature_flags`, `system_settings`.

`audit_logs` is append-only: a trigger raises on UPDATE or DELETE, and no client role
has INSERT.

## Billing

`plans`, `subscriptions`, `payment_transactions`, `payment_webhooks`. Clients may read
their own subscription; only the webhook function writes.

## AI

`ai_conversations`, `ai_messages`, `knowledge_documents`, `knowledge_chunks`
(`vector(1536)` with an ivfflat cosine index).

## Conventions

- Money is integer minor units (`price_cents`, `amount_cents`) with an ISO currency code.
- Soft deletion (`deleted_at`) only where recovery matters: profiles, courses, posts,
  comments, resources, labs, groups, conversations, messages.
- Every mutable table has `updated_at` maintained by trigger.
- Enumerations are Postgres enums so invalid states cannot be stored.

## Migrations and rollback

```
20261210090000_extensions_and_types.sql
20261210090100_identity.sql
20261210090200_academy.sql
20261210090300_community.sql
20261210090400_messaging.sql
20261210090500_resources_labs.sql
20261210090600_platform_ops.sql
20261210090700_billing.sql
20261210090800_ai.sql
20261210090900_rls_policies.sql
20261210091000_storage.sql
20261210091100_realtime.sql
20261210091200_reference_data.sql
20261210091300_auth_hooks.sql
20261210091400_rate_limits.sql
```

`supabase/rollback/0001_drop_foundation.sql` reverses the whole set and is tested:
after it runs, `public` contains zero tables and zero enum types.

For production changes: take a backup or confirm PITR, apply forward-only migrations,
and keep an inverse script reviewed in the same pull request. Never edit an applied
migration.
