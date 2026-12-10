# Authorization

Authorization is enforced by Postgres policies and by Edge Function checks. The UI only
reflects those decisions.

## Roles

| Role | Staff | Typical grants |
| --- | --- | --- |
| `member` | no | own rows only |
| `premium_member` | no | entitlement via subscription |
| `instructor` | no | sees enrolled students and progress for own courses |
| `mentor` | no | knowledge base read |
| `moderator` | yes | moderation read/act, content, groups, messages |
| `administrator` | yes | users, courses, resources, labs, settings, billing read, audit read |
| `super_administrator` | yes | every permission, including `roles.manage` and `billing.manage` |

## Permissions

`users.read`, `users.manage`, `roles.read`, `roles.manage`, `courses.manage`,
`groups.moderate`, `content.moderate`, `messages.moderate`, `resources.manage`,
`resources.moderate`, `labs.manage`, `moderation.read`, `moderation.act`, `audit.read`,
`settings.manage`, `billing.read`, `billing.manage`, `notifications.send`,
`knowledge.read`, `knowledge.manage`.

## How a check runs

1. **Database**: policies call `security definer` helpers (`has_permission`,
   `is_group_member`, `can_view_post`, `is_conversation_member`, `is_enrolled`, ...).
   Definer rights prevent recursive RLS evaluation.
2. **Edge Functions**: `authenticate()` verifies the JWT with Supabase, loads roles and
   permissions from `user_roles`, and rejects deleted profiles. `requirePermission()` and
   `requireStaffMfa()` then gate the operation.
3. **Admin app**: `evaluateStaffGate` decides navigation and page access, but the query
   underneath still runs as the user, so a UI mistake cannot widen access.

Client-supplied role names and user IDs are never trusted: `posts_insert` requires
`author_id = auth.uid()`, `messages_insert` requires `sender_id = auth.uid()`, and role
writes are not granted to client roles at all.

## Privilege escalation defences

- `user_roles` has no INSERT/UPDATE/DELETE grant for `anon` or `authenticated`; role
  changes happen through the `admin-users` function.
- `guard_role_assignment` blocks staff grants without `roles.manage`.
- `guard_last_super_admin` blocks removing the final super administrator.
- Staff functions require `aal2`, so a stolen password alone is not enough.
- Every privileged action writes an audit row.

## Tested behaviour

`scripts/db/test-rls.sql` runs 48 assertions against a real Postgres with the migrations
applied, acting as anonymous, member, group owner, enrolled member and super
administrator. It covers profile privacy, cross-tenant reads, spoofed authors and
senders, private messages, secret groups, subscriptions, audit immutability, role
escalation, storage folder ownership and column-level secrecy of lab flags.
