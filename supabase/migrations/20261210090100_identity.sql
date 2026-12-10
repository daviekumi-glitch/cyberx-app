-- CyberX foundation: identity, RBAC and profile tables.

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username extensions.citext not null unique,
  display_name text not null,
  avatar_path text,
  bio text,
  headline text,
  country char(2),
  timezone text not null default 'UTC',
  locale text not null default 'en',
  website_url text,
  is_private boolean not null default false,
  onboarding_completed boolean not null default false,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint profiles_username_format check (username ~ '^[a-z0-9_]{3,30}$'),
  constraint profiles_display_name_length check (char_length(display_name) between 1 and 60),
  constraint profiles_bio_length check (bio is null or char_length(bio) <= 500)
);

comment on table public.profiles is 'Public profile for every authenticated user. Created by trigger on auth.users.';
comment on column public.profiles.deleted_at is 'Soft delete marker; set when an account deletion is requested.';

create index profiles_username_idx on public.profiles (username);
create index profiles_display_name_trgm_idx on public.profiles (lower(display_name));

-- ---------------------------------------------------------------- roles
create table public.roles (
  id uuid primary key default gen_random_uuid(),
  key public.app_role not null unique,
  name text not null,
  description text,
  is_staff boolean not null default false,
  rank smallint not null default 0,
  created_at timestamptz not null default now()
);

create table public.permissions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  description text not null,
  created_at timestamptz not null default now(),
  constraint permissions_key_format check (key ~ '^[a-z_]+\.[a-z_]+$')
);

create table public.role_permissions (
  role_id uuid not null references public.roles (id) on delete cascade,
  permission_id uuid not null references public.permissions (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (role_id, permission_id)
);

create table public.user_roles (
  user_id uuid not null references public.profiles (id) on delete cascade,
  role_id uuid not null references public.roles (id) on delete cascade,
  granted_by uuid references public.profiles (id) on delete set null,
  granted_at timestamptz not null default now(),
  expires_at timestamptz,
  primary key (user_id, role_id)
);

create index user_roles_user_idx on public.user_roles (user_id);

-- ---------------------------------------------------------------- settings & devices
create table public.user_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  theme text not null default 'dark',
  language text not null default 'en',
  reduce_motion boolean not null default false,
  email_notifications boolean not null default true,
  push_notifications boolean not null default true,
  marketing_emails boolean not null default false,
  notification_digest text not null default 'daily',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_settings_theme check (theme in ('dark', 'light', 'system')),
  constraint user_settings_digest check (notification_digest in ('off', 'daily', 'weekly'))
);

create table public.user_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  device_name text,
  platform text not null,
  push_token text,
  app_version text,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  constraint user_devices_platform check (platform in ('android', 'ios', 'web', 'unknown'))
);

create unique index user_devices_push_token_key on public.user_devices (push_token) where push_token is not null;
create index user_devices_user_idx on public.user_devices (user_id);

-- ---------------------------------------------------------------- skills, blocks, follows
create table public.user_skills (
  user_id uuid not null references public.profiles (id) on delete cascade,
  skill text not null,
  level public.skill_level not null default 'beginner',
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, skill),
  constraint user_skills_skill_length check (char_length(skill) between 2 and 40)
);

create table public.user_blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint user_blocks_no_self check (blocker_id <> blocked_id)
);

create table public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  following_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  constraint follows_no_self check (follower_id <> following_id)
);

create index follows_following_idx on public.follows (following_id);

-- ---------------------------------------------------------------- helpers
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.current_user_id()
returns uuid
language sql
stable
as $$
  select auth.uid();
$$;

-- Permission checks run as definer so RLS on user_roles cannot recurse.
create or replace function public.has_permission(p_permission text, p_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.role_permissions rp on rp.role_id = ur.role_id
    join public.permissions p on p.id = rp.permission_id
    where ur.user_id = p_user
      and p.key = p_permission
      and (ur.expires_at is null or ur.expires_at > now())
  );
$$;

create or replace function public.has_role(p_role public.app_role, p_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = p_user
      and r.key = p_role
      and (ur.expires_at is null or ur.expires_at > now())
  );
$$;

create or replace function public.is_staff(p_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = p_user
      and r.is_staff
      and (ur.expires_at is null or ur.expires_at > now())
  );
$$;

create or replace function public.is_blocked_between(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.user_blocks b
    where (b.blocker_id = p_a and b.blocked_id = p_b)
       or (b.blocker_id = p_b and b.blocked_id = p_a)
  );
$$;

create or replace function public.is_following(p_follower uuid, p_following uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.follows f
    where f.follower_id = p_follower and f.following_id = p_following
  );
$$;

create or replace function public.is_profile_public(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = p_user and p.deleted_at is null and p.is_private = false
  );
$$;

-- ---------------------------------------------------------------- new user bootstrap
create or replace function app_private.generate_username(p_email text, p_user uuid)
returns extensions.citext
language plpgsql
as $$
declare
  base text;
  candidate extensions.citext;
  suffix int := 0;
begin
  base := lower(regexp_replace(coalesce(split_part(p_email, '@', 1), 'member'), '[^a-z0-9_]', '', 'g'));
  if char_length(base) < 3 then
    base := 'member';
  end if;
  base := left(base, 24);
  candidate := base;
  while exists (select 1 from public.profiles where username = candidate) loop
    suffix := suffix + 1;
    candidate := left(base, 24) || '_' || suffix::text;
  end loop;
  return candidate;
end;
$$;

create or replace function app_private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_username extensions.citext;
  v_display text;
  v_role_id uuid;
begin
  -- Honour a username chosen at signup when it is valid and still available.
  if new.raw_user_meta_data ->> 'username' ~ '^[a-z0-9_]{3,30}$'
     and not exists (
       select 1 from public.profiles
       where username = (new.raw_user_meta_data ->> 'username')::extensions.citext
     )
  then
    v_username := (new.raw_user_meta_data ->> 'username')::extensions.citext;
  else
    v_username := app_private.generate_username(new.email, new.id);
  end if;
  v_display := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    initcap(replace(v_username::text, '_', ' '))
  );

  insert into public.profiles (id, username, display_name, avatar_path)
  values (new.id, v_username, v_display, null)
  on conflict (id) do nothing;

  insert into public.user_settings (user_id) values (new.id) on conflict do nothing;
  insert into public.notification_preferences (user_id) values (new.id) on conflict do nothing;

  select id into v_role_id from public.roles where key = 'member';
  if v_role_id is not null then
    insert into public.user_roles (user_id, role_id) values (new.id, v_role_id)
    on conflict do nothing;
  end if;

  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger user_settings_set_updated_at
  before update on public.user_settings
  for each row execute function public.set_updated_at();
