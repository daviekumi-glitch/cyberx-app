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
