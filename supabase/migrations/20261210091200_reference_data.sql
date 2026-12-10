-- CyberX foundation: reference data (roles, permissions, plans, taxonomies).
-- Idempotent so it is safe to re-run against an existing project.

insert into public.roles (key, name, description, is_staff, rank) values
  ('member', 'Member', 'Standard platform member.', false, 10),
  ('premium_member', 'Premium Member', 'Member with an active paid plan.', false, 20),
  ('instructor', 'Instructor', 'Creates and teaches courses.', false, 30),
  ('mentor', 'Mentor', 'Guides members through mentorship.', false, 40),
  ('moderator', 'Moderator', 'Moderates community content and reports.', true, 50),
  ('administrator', 'Administrator', 'Runs the platform day to day.', true, 60),
  ('super_administrator', 'Super Administrator', 'Full platform control.', true, 100)
on conflict (key) do update set name = excluded.name, description = excluded.description,
  is_staff = excluded.is_staff, rank = excluded.rank;

insert into public.permissions (key, description) values
  ('users.read', 'View private user records'),
  ('users.manage', 'Update and suspend user accounts'),
  ('roles.read', 'View roles and role assignments'),
  ('roles.manage', 'Grant and revoke roles'),
  ('courses.manage', 'Create, publish and archive courses'),
  ('groups.moderate', 'Moderate groups and memberships'),
  ('content.moderate', 'Moderate posts and comments'),
  ('messages.moderate', 'Review and moderate messages'),
  ('resources.manage', 'Manage the learning resource library'),
  ('resources.moderate', 'Review resource submissions'),
  ('labs.manage', 'Manage labs, competitions and challenges'),
  ('moderation.read', 'View reports and moderation history'),
  ('moderation.act', 'Take moderation actions'),
  ('audit.read', 'Read the audit log'),
  ('settings.manage', 'Change platform settings and feature flags'),
  ('billing.read', 'View subscriptions and payments'),
  ('billing.manage', 'Manage plans and billing operations'),
  ('notifications.send', 'Send platform notifications'),
  ('knowledge.read', 'View the AI knowledge base'),
  ('knowledge.manage', 'Manage the AI knowledge base')
on conflict (key) do update set description = excluded.description;

with mapping (role_key, permission_key) as (
  values
    ('instructor', 'knowledge.read'),
    ('mentor', 'knowledge.read'),
    ('moderator', 'users.read'),
    ('moderator', 'content.moderate'),
    ('moderator', 'groups.moderate'),
    ('moderator', 'messages.moderate'),
    ('moderator', 'resources.moderate'),
    ('moderator', 'moderation.read'),
    ('moderator', 'moderation.act'),
    ('administrator', 'users.read'),
    ('administrator', 'users.manage'),
    ('administrator', 'roles.read'),
    ('administrator', 'courses.manage'),
    ('administrator', 'groups.moderate'),
    ('administrator', 'content.moderate'),
    ('administrator', 'messages.moderate'),
    ('administrator', 'resources.manage'),
    ('administrator', 'resources.moderate'),
    ('administrator', 'labs.manage'),
    ('administrator', 'moderation.read'),
    ('administrator', 'moderation.act'),
    ('administrator', 'audit.read'),
    ('administrator', 'settings.manage'),
    ('administrator', 'billing.read'),
    ('administrator', 'notifications.send'),
    ('administrator', 'knowledge.read'),
    ('administrator', 'knowledge.manage')
)
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id from mapping m
join public.roles r on r.key = m.role_key::public.app_role
join public.permissions p on p.key = m.permission_key
on conflict do nothing;

-- Super administrator receives every permission, including future ones.
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id from public.roles r cross join public.permissions p
where r.key = 'super_administrator'
on conflict do nothing;

insert into public.plans (key, name, description, price_cents, currency, billing_interval, features) values
  ('free', 'Free', 'Access to the public academy and community.', 0, 'USD', 'month',
   '["Community access","Free courses","Public resources"]'::jsonb),
  ('premium_monthly', 'Premium Monthly', 'Full academy, labs and premium resources.', 1500, 'USD', 'month',
   '["All courses","Hands-on labs","Premium resources","Certificates"]'::jsonb),
  ('premium_yearly', 'Premium Yearly', 'Premium access billed annually.', 15000, 'USD', 'year',
   '["All courses","Hands-on labs","Premium resources","Certificates","Priority mentorship"]'::jsonb)
on conflict (key) do update set name = excluded.name, description = excluded.description,
  price_cents = excluded.price_cents, billing_interval = excluded.billing_interval,
  features = excluded.features;

insert into public.course_categories (slug, name, description, sort_order) values
  ('offensive-security', 'Offensive Security', 'Penetration testing, red teaming and exploitation.', 10),
  ('defensive-security', 'Defensive Security', 'Blue team, detection engineering and incident response.', 20),
  ('cloud-security', 'Cloud Security', 'Securing cloud infrastructure and identities.', 30),
  ('governance-risk', 'Governance, Risk & Compliance', 'GRC, audit and security leadership.', 40)
on conflict (slug) do nothing;

insert into public.resource_categories (slug, name, description) values
  ('tools', 'Tools', 'Utilities and platforms used by practitioners.'),
  ('cheatsheets', 'Cheatsheets', 'Quick reference material.'),
  ('writeups', 'Writeups', 'Walkthroughs and lab reports.'),
  ('learning', 'Learning', 'Courses, books and guided material.')
on conflict (slug) do nothing;

insert into public.feature_flags (key, description, enabled, rollout_percent) values
  ('community_feed', 'Community feed and posts', true, 100),
  ('messaging', 'Direct and group messaging', true, 100),
  ('labs', 'Hands-on lab environment', false, 0),
  ('competitions', 'Competitions and challenges', false, 0),
  ('ai_assistant', 'AI assistant gateway', false, 0),
  ('certifications', 'Certification issuance', false, 0)
on conflict (key) do nothing;

insert into public.system_settings (key, value, description, is_public) values
  ('platform.name', '"CyberX"'::jsonb, 'Public platform name', true),
  ('platform.support_email', '"support@cyberx.example"'::jsonb, 'Public support address', true),
  ('platform.min_app_version', '"0.1.0"'::jsonb, 'Minimum supported Android version', true),
  ('security.staff_mfa_required', 'true'::jsonb, 'Staff accounts must use MFA', false)
on conflict (key) do nothing;
