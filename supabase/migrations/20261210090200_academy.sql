-- CyberX foundation: academy (courses, sections, lessons, enrollment, progress).

create table public.course_categories (
  id uuid primary key default gen_random_uuid(),
  slug extensions.citext not null unique,
  name text not null,
  description text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  constraint course_categories_slug_format check (slug ~ '^[a-z0-9-]{2,60}$')
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  slug extensions.citext not null unique,
  title text not null,
  subtitle text,
  description text,
  category_id uuid references public.course_categories (id) on delete set null,
  level public.course_level not null default 'beginner',
  status public.content_status not null default 'draft',
  thumbnail_path text,
  price_cents int not null default 0,
  currency char(3) not null default 'USD',
  duration_minutes int,
  is_premium boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint courses_price_non_negative check (price_cents >= 0),
  constraint courses_slug_format check (slug ~ '^[a-z0-9-]{2,80}$'),
  constraint courses_title_length check (char_length(title) between 3 and 140)
);

create index courses_status_idx on public.courses (status) where deleted_at is null;
create index courses_category_idx on public.courses (category_id);

create table public.course_instructors (
  course_id uuid not null references public.courses (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'instructor',
  created_at timestamptz not null default now(),
  primary key (course_id, user_id),
  constraint course_instructors_role check (role in ('lead', 'instructor', 'assistant'))
);

create index course_instructors_user_idx on public.course_instructors (user_id);

create table public.course_sections (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  title text not null,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (course_id, position)
);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  section_id uuid not null references public.course_sections (id) on delete cascade,
  title text not null,
  content_md text,
  lesson_type public.lesson_type not null default 'text',
  position int not null default 0,
  duration_minutes int,
  is_preview boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (section_id, position)
);

create index lessons_course_idx on public.lessons (course_id);

create table public.lesson_videos (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null unique references public.lessons (id) on delete cascade,
  provider text not null default 'mux',
  playback_id text,
  asset_id text,
  duration_seconds int,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lesson_videos_provider check (provider in ('mux', 'cloudflare', 'bunny', 'external')),
  constraint lesson_videos_status check (status in ('pending', 'processing', 'ready', 'failed'))
);

create table public.course_enrollments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status public.enrollment_status not null default 'active',
  progress_percent smallint not null default 0,
  enrolled_at timestamptz not null default now(),
  completed_at timestamptz,
  last_activity_at timestamptz not null default now(),
  unique (course_id, user_id),
  constraint course_enrollments_progress_range check (progress_percent between 0 and 100)
);

create index course_enrollments_user_idx on public.course_enrollments (user_id);

create table public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.course_enrollments (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status public.progress_status not null default 'not_started',
  seconds_watched int not null default 0,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (enrollment_id, lesson_id),
  constraint lesson_progress_seconds_non_negative check (seconds_watched >= 0)
);

create index lesson_progress_user_idx on public.lesson_progress (user_id);

create or replace function public.is_course_instructor(p_course uuid, p_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.course_instructors ci
    where ci.course_id = p_course and ci.user_id = p_user
  );
$$;

create or replace function public.is_enrolled(p_course uuid, p_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.course_enrollments e
    where e.course_id = p_course and e.user_id = p_user and e.status <> 'cancelled'
  );
$$;

create trigger courses_set_updated_at before update on public.courses
  for each row execute function public.set_updated_at();
create trigger course_sections_set_updated_at before update on public.course_sections
  for each row execute function public.set_updated_at();
create trigger lessons_set_updated_at before update on public.lessons
  for each row execute function public.set_updated_at();
create trigger lesson_videos_set_updated_at before update on public.lesson_videos
  for each row execute function public.set_updated_at();
