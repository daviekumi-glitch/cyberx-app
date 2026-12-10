-- CyberX academy surfaces: read models for the public catalog and course outline.
--
-- Why functions instead of plain selects:
--   * `lessons_select` gates whole rows on can_view_lesson(), so a visitor could
--     not see a course outline before enrolling, which made the catalog useless.
--   * Row level security cannot hide a single column, so the outline is exposed
--     through a security definer function that returns titles and structure only.
--     Lesson bodies stay behind can_view_lesson().
-- Both functions only ever expose published, non-deleted courses.

create or replace function public.course_catalog()
returns table (
  course_id uuid,
  slug text,
  title text,
  subtitle text,
  level public.course_level,
  is_premium boolean,
  price_cents int,
  currency text,
  duration_minutes int,
  category_name text,
  category_slug text,
  section_count int,
  lesson_count int,
  preview_count int,
  instructor_count int
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    c.id,
    c.slug::text,
    c.title,
    c.subtitle,
    c.level,
    c.is_premium,
    c.price_cents,
    c.currency::text,
    c.duration_minutes,
    cat.name,
    cat.slug::text,
    (select count(*)::int from public.course_sections s where s.course_id = c.id),
    (select count(*)::int from public.lessons l where l.course_id = c.id),
    (select count(*)::int from public.lessons l where l.course_id = c.id and l.is_preview),
    (select count(*)::int from public.course_instructors i where i.course_id = c.id)
  from public.courses c
  left join public.course_categories cat on cat.id = c.category_id
  where c.status = 'published'
    and c.deleted_at is null
  order by cat.sort_order nulls last, c.title;
$$;

create or replace function public.course_outline(p_course_slug text)
returns table (
  section_id uuid,
  section_title text,
  section_position int,
  lesson_id uuid,
  lesson_title text,
  lesson_position int,
  lesson_type public.lesson_type,
  duration_minutes int,
  is_preview boolean,
  is_locked boolean
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    s.id,
    s.title,
    s.position,
    l.id,
    l.title,
    l.position,
    l.lesson_type,
    l.duration_minutes,
    l.is_preview,
    not (
      l.is_preview
      or public.is_enrolled(c.id)
      or public.is_course_instructor(c.id)
      or public.has_permission('courses.manage')
    )
  from public.courses c
  join public.course_sections s on s.course_id = c.id
  join public.lessons l on l.section_id = s.id
  where c.status = 'published'
    and c.deleted_at is null
    and c.slug::text = lower(trim(p_course_slug))
  order by s.position, l.position;
$$;

revoke all on function public.course_catalog() from public;
revoke all on function public.course_outline(text) from public;

grant execute on function public.course_catalog() to anon, authenticated;
grant execute on function public.course_outline(text) to anon, authenticated;
