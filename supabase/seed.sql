-- Local development seed only. Never run against production.
-- Reference data (roles, permissions, plans, flags, taxonomies) is created by
-- the migrations and is the only data a fresh environment needs.

insert into public.courses (slug, title, subtitle, description, level, status, published_at)
values (
  'foundations-of-defensive-security',
  'Foundations of Defensive Security',
  'Start here: how defenders think, detect and respond.',
  'A short introductory course used to verify the academy pipeline locally.',
  'beginner',
  'published',
  now()
)
on conflict (slug) do nothing;

insert into public.resources (slug, title, summary, url, resource_type, status, published_at)
values (
  'mitre-attack-navigator',
  'MITRE ATT&CK Navigator',
  'Map adversary techniques against your detection coverage.',
  'https://mitre-attack.github.io/attack-navigator/',
  'tool',
  'published',
  now()
)
on conflict (slug) do nothing;

-- One section with three lessons so the academy pipeline can be exercised locally:
-- the first lesson is a preview (visible to anonymous visitors), the rest unlock on enrolment.
insert into public.course_sections (course_id, title, position)
select id, 'How defenders think', 1
from public.courses
where slug = 'foundations-of-defensive-security'
on conflict (course_id, position) do nothing;

insert into public.lessons (course_id, section_id, title, content_md, lesson_type, position, duration_minutes, is_preview)
select
  c.id,
  s.id,
  v.title,
  v.content_md,
  v.lesson_type::public.lesson_type,
  v.position,
  v.duration_minutes,
  v.is_preview
from public.courses c
join public.course_sections s on s.course_id = c.id and s.position = 1
cross join (values
  (
    'The defender''s mindset',
    E'Defensive security starts with an assumption: something will get through.\n\nThe job is not to build an unbreakable wall. It is to shorten the time between a compromise starting and somebody noticing it, then acting on it.\n\nThree questions frame almost every defensive decision:\n\n1. What do we have that an attacker wants?\n2. How would we know if they were already here?\n3. What happens in the first hour after we find out?\n\nIf a control cannot answer one of those, it is decoration.',
    'text', 1, 12, true
  ),
  (
    'Mapping what you own',
    E'You cannot defend an asset you cannot list.\n\nStart with the systems that hold or move data, then the identities that can reach them. Record owner, location, data classification and how it authenticates.\n\nThe output is a short register, not a spreadsheet that nobody reads. Five rows that are accurate beat five hundred that are guessed.',
    'text', 2, 15, false
  ),
  (
    'Detection before tooling',
    E'Buying a detection tool before deciding what detection means is how budgets disappear.\n\nWrite the behaviour you need to see in plain language first: "a service account authenticating from outside the datacentre". Then find the signal that proves it, then the tool that carries the signal.\n\nEvery alert needs an owner and an expected response, or it is noise with a timestamp.',
    'text', 3, 18, false
  )
) as v(title, content_md, lesson_type, position, duration_minutes, is_preview)
where c.slug = 'foundations-of-defensive-security'
on conflict (section_id, position) do nothing;
