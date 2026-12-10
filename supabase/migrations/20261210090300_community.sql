-- CyberX foundation: community (posts, media, reactions, comments, groups).

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  slug extensions.citext not null unique,
  name text not null,
  description text,
  visibility public.group_visibility not null default 'public',
  owner_id uuid not null references public.profiles (id) on delete cascade,
  avatar_path text,
  member_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint groups_slug_format check (slug ~ '^[a-z0-9-]{2,60}$')
);

create index groups_visibility_idx on public.groups (visibility) where deleted_at is null;

create table public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  member_role public.group_member_role not null default 'member',
  status public.group_member_status not null default 'active',
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create index group_members_user_idx on public.group_members (user_id);

create table public.group_channels (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  name text not null,
  topic text,
  kind public.channel_kind not null default 'text',
  position int not null default 0,
  created_at timestamptz not null default now(),
  unique (group_id, name)
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  group_id uuid references public.groups (id) on delete cascade,
  body text not null,
  visibility public.post_visibility not null default 'public',
  status public.post_status not null default 'published',
  is_pinned boolean not null default false,
  reaction_count int not null default 0,
  comment_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint posts_body_length check (char_length(body) between 1 and 5000),
  constraint posts_group_visibility check (
    (group_id is null and visibility <> 'group') or (group_id is not null and visibility = 'group')
  )
);

create index posts_author_idx on public.posts (author_id, created_at desc);
create index posts_feed_idx on public.posts (created_at desc) where status = 'published' and deleted_at is null;
create index posts_group_idx on public.posts (group_id, created_at desc);

create table public.post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  storage_path text not null,
  media_type text not null,
  width int,
  height int,
  position int not null default 0,
  created_at timestamptz not null default now(),
  constraint post_media_type check (media_type in ('image', 'video', 'audio', 'document')),
  constraint post_media_path check (storage_path ~ '^[0-9a-f-]{36}/')
);

create index post_media_post_idx on public.post_media (post_id, position);

create table public.post_reactions (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  reaction public.reaction_type not null default 'like',
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  parent_id uuid references public.comments (id) on delete cascade,
  body text not null,
  status public.post_status not null default 'published',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint comments_body_length check (char_length(body) between 1 and 2000)
);

create index comments_post_idx on public.comments (post_id, created_at);

-- ---------------------------------------------------------------- helpers
create or replace function public.is_group_member(p_group uuid, p_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.group_members m
    where m.group_id = p_group and m.user_id = p_user and m.status = 'active'
  );
$$;

create or replace function public.can_view_group(p_group uuid, p_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.groups g
    where g.id = p_group
      and g.deleted_at is null
      and (
        g.visibility = 'public'
        or public.is_group_member(g.id, p_user)
        or public.has_permission('groups.moderate', p_user)
      )
  );
$$;

create or replace function public.can_view_post(p_post uuid, p_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.posts p
    join public.profiles author on author.id = p.author_id
    where p.id = p_post
      and p.status = 'published'
      and p.deleted_at is null
      and author.deleted_at is null
      and (
        p.author_id = p_user
        or public.has_permission('content.moderate', p_user)
        or (
          not public.is_blocked_between(p.author_id, p_user)
          and (
            (p.visibility = 'public' and not author.is_private)
            or (p.visibility = 'followers' and public.is_following(p_user, p.author_id))
            or (p.visibility = 'group' and public.is_group_member(p.group_id, p_user))
          )
        )
      )
  );
$$;

-- Keep denormalised counters accurate without client trust.
create or replace function app_private.sync_post_counters()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_table_name = 'post_reactions' then
    if tg_op = 'INSERT' then
      update public.posts set reaction_count = reaction_count + 1 where id = new.post_id;
    elsif tg_op = 'DELETE' then
      update public.posts set reaction_count = greatest(reaction_count - 1, 0) where id = old.post_id;
    end if;
  elsif tg_table_name = 'comments' then
    if tg_op = 'INSERT' and new.status = 'published' then
      update public.posts set comment_count = comment_count + 1 where id = new.post_id;
    elsif tg_op = 'DELETE' then
      update public.posts set comment_count = greatest(comment_count - 1, 0) where id = old.post_id;
    end if;
  end if;
  return null;
end;
$$;

create trigger post_reactions_sync_counters
  after insert or delete on public.post_reactions
  for each row execute function app_private.sync_post_counters();

create trigger comments_sync_counters
  after insert or delete on public.comments
  for each row execute function app_private.sync_post_counters();

create or replace function app_private.sync_group_member_count()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' and new.status = 'active' then
    update public.groups set member_count = member_count + 1 where id = new.group_id;
  elsif tg_op = 'DELETE' and old.status = 'active' then
    update public.groups set member_count = greatest(member_count - 1, 0) where id = old.group_id;
  elsif tg_op = 'UPDATE' then
    if old.status <> 'active' and new.status = 'active' then
      update public.groups set member_count = member_count + 1 where id = new.group_id;
    elsif old.status = 'active' and new.status <> 'active' then
      update public.groups set member_count = greatest(member_count - 1, 0) where id = new.group_id;
    end if;
  end if;
  return null;
end;
$$;

create trigger group_members_sync_count
  after insert or update or delete on public.group_members
  for each row execute function app_private.sync_group_member_count();

create trigger groups_set_updated_at before update on public.groups
  for each row execute function public.set_updated_at();
create trigger posts_set_updated_at before update on public.posts
  for each row execute function public.set_updated_at();
create trigger comments_set_updated_at before update on public.comments
  for each row execute function public.set_updated_at();
