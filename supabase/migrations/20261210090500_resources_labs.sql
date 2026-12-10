-- CyberX foundation: learning resources, hands-on labs and competitions.

create table public.resource_categories (
  id uuid primary key default gen_random_uuid(),
  slug extensions.citext not null unique,
  name text not null,
  description text,
  created_at timestamptz not null default now(),
  constraint resource_categories_slug_format check (slug ~ '^[a-z0-9-]{2,60}$')
);

create table public.resources (
  id uuid primary key default gen_random_uuid(),
  slug extensions.citext not null unique,
  title text not null,
  summary text,
  url text,
  content_md text,
  category_id uuid references public.resource_categories (id) on delete set null,
  resource_type public.resource_type not null default 'article',
  difficulty public.difficulty not null default 'medium',
  is_premium boolean not null default false,
  status public.content_status not null default 'draft',
  author_id uuid references public.profiles (id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint resources_slug_format check (slug ~ '^[a-z0-9-]{2,80}$'),
  constraint resources_url_scheme check (url is null or url ~ '^https://')
);

create index resources_status_idx on public.resources (status) where deleted_at is null;
create index resources_category_idx on public.resources (category_id);

create table public.resource_submissions (
  id uuid primary key default gen_random_uuid(),
  submitted_by uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  url text not null,
  description text,
  category_id uuid references public.resource_categories (id) on delete set null,
  status public.submission_status not null default 'pending',
  reviewer_id uuid references public.profiles (id) on delete set null,
  review_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint resource_submissions_url_scheme check (url ~ '^https://')
);

create index resource_submissions_status_idx on public.resource_submissions (status);

create table public.resource_reviews (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid not null references public.resources (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  rating smallint not null,
  body text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (resource_id, user_id),
  constraint resource_reviews_rating check (rating between 1 and 5),
  constraint resource_reviews_body_length check (body is null or char_length(body) <= 2000)
);

create table public.labs (
  id uuid primary key default gen_random_uuid(),
  slug extensions.citext not null unique,
  title text not null,
  description text,
  category text,
  difficulty public.difficulty not null default 'easy',
  is_premium boolean not null default false,
  estimated_minutes int,
  status public.content_status not null default 'draft',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint labs_slug_format check (slug ~ '^[a-z0-9-]{2,80}$')
);

create index labs_status_idx on public.labs (status) where deleted_at is null;

create table public.lab_attempts (
  id uuid primary key default gen_random_uuid(),
  lab_id uuid not null references public.labs (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status public.lab_attempt_status not null default 'in_progress',
  attempts int not null default 0,
  score int,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  constraint lab_attempts_attempts_non_negative check (attempts >= 0)
);

create index lab_attempts_user_idx on public.lab_attempts (user_id, lab_id);

create table public.competitions (
  id uuid primary key default gen_random_uuid(),
  slug extensions.citext not null unique,
  title text not null,
  description text,
  status public.competition_status not null default 'draft',
  starts_at timestamptz,
  ends_at timestamptz,
  is_premium boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint competitions_window check (ends_at is null or starts_at is null or ends_at > starts_at)
);

create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid references public.competitions (id) on delete cascade,
  title text not null,
  description text,
  category text,
  difficulty public.difficulty not null default 'easy',
  points int not null default 100,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint challenges_points_positive check (points > 0)
);

create index challenges_competition_idx on public.challenges (competition_id);

-- Flags live in a private schema: no client role has any privilege on these tables.
create table app_private.lab_flags (
  lab_id uuid primary key references public.labs (id) on delete cascade,
  flag_hash text not null,
  updated_at timestamptz not null default now()
);

create table app_private.challenge_flags (
  challenge_id uuid primary key references public.challenges (id) on delete cascade,
  flag_hash text not null,
  updated_at timestamptz not null default now()
);

revoke all on app_private.lab_flags, app_private.challenge_flags from public;

create table public.challenge_submissions (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  is_correct boolean not null default false,
  points_awarded int not null default 0,
  created_at timestamptz not null default now(),
  constraint challenge_submissions_points_non_negative check (points_awarded >= 0)
);

create index challenge_submissions_user_idx on public.challenge_submissions (user_id, challenge_id);

create trigger resources_set_updated_at before update on public.resources
  for each row execute function public.set_updated_at();
create trigger resource_submissions_set_updated_at before update on public.resource_submissions
  for each row execute function public.set_updated_at();
create trigger resource_reviews_set_updated_at before update on public.resource_reviews
  for each row execute function public.set_updated_at();
create trigger labs_set_updated_at before update on public.labs
  for each row execute function public.set_updated_at();
create trigger competitions_set_updated_at before update on public.competitions
  for each row execute function public.set_updated_at();
create trigger challenges_set_updated_at before update on public.challenges
  for each row execute function public.set_updated_at();
