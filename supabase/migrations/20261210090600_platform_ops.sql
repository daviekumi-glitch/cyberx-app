-- CyberX foundation: notifications, moderation, audit, feature flags, settings.

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type public.notification_type not null default 'system',
  title text not null,
  body text,
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint notifications_title_length check (char_length(title) between 1 and 140)
);

create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;

create table public.notification_preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  in_app boolean not null default true,
  email boolean not null default true,
  push boolean not null default true,
  digest text not null default 'daily',
  quiet_hours_start smallint,
  quiet_hours_end smallint,
  updated_at timestamptz not null default now(),
  constraint notification_preferences_digest check (digest in ('off', 'daily', 'weekly')),
  constraint notification_preferences_quiet_hours check (
    (quiet_hours_start is null and quiet_hours_end is null)
    or (quiet_hours_start between 0 and 23 and quiet_hours_end between 0 and 23)
  )
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles (id) on delete set null,
  target_type public.report_target not null,
  target_id uuid not null,
  reason text not null,
  details text,
  status public.report_status not null default 'open',
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reports_reason_length check (char_length(reason) between 3 and 200)
);

create index reports_status_idx on public.reports (status, created_at desc);
create index reports_target_idx on public.reports (target_type, target_id);

create table public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  moderator_id uuid references public.profiles (id) on delete set null,
  report_id uuid references public.reports (id) on delete set null,
  action public.moderation_action_type not null,
  target_user_id uuid references public.profiles (id) on delete set null,
  target_type public.report_target,
  target_id uuid,
  notes text,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  constraint moderation_actions_notes_length check (notes is null or char_length(notes) <= 2000)
);

create index moderation_actions_target_user_idx on public.moderation_actions (target_user_id);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  target_type text,
  target_id text,
  metadata jsonb not null default '{}'::jsonb,
  ip inet,
  user_agent text,
  created_at timestamptz not null default now(),
  constraint audit_logs_action_length check (char_length(action) between 3 and 100)
);

create index audit_logs_actor_idx on public.audit_logs (actor_id, created_at desc);
create index audit_logs_created_idx on public.audit_logs (created_at desc);

create table public.feature_flags (
  key text primary key,
  description text,
  enabled boolean not null default false,
  rollout_percent smallint not null default 0,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  constraint feature_flags_rollout check (rollout_percent between 0 and 100),
  constraint feature_flags_key_format check (key ~ '^[a-z0-9_]{3,60}$')
);

create table public.system_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  description text,
  is_public boolean not null default false,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  constraint system_settings_key_format check (key ~ '^[a-z0-9_.]{3,80}$')
);

create trigger reports_set_updated_at before update on public.reports
  for each row execute function public.set_updated_at();
create trigger notification_preferences_set_updated_at before update on public.notification_preferences
  for each row execute function public.set_updated_at();
create trigger feature_flags_set_updated_at before update on public.feature_flags
  for each row execute function public.set_updated_at();
create trigger system_settings_set_updated_at before update on public.system_settings
  for each row execute function public.set_updated_at();

-- Append-only audit trail: writes happen through trusted backend code only.
create or replace function public.prevent_audit_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'audit_logs is append-only' using errcode = '42501';
end;
$$;

create trigger audit_logs_no_update before update or delete on public.audit_logs
  for each row execute function public.prevent_audit_mutation();
