-- Deterministic fixtures for the RLS test suite.

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-4111-8111-111111111111', 'admin@cyberx.test', '{"display_name":"Ada Admin"}'),
  ('22222222-2222-4222-8222-222222222222', 'member@cyberx.test', '{"display_name":"Mo Member"}'),
  ('33333333-3333-4333-8333-333333333333', 'other@cyberx.test', '{"display_name":"Ola Other"}'),
  ('44444444-4444-4444-8444-444444444444', 'private@cyberx.test', '{"display_name":"Pri Private"}')
on conflict (id) do nothing;

update public.profiles set is_private = true where id = '44444444-4444-4444-8444-444444444444';

insert into public.user_roles (user_id, role_id)
select '11111111-1111-4111-8111-111111111111', id from public.roles where key = 'super_administrator'
on conflict do nothing;

insert into public.follows (follower_id, following_id)
values ('22222222-2222-4222-8222-222222222222', '33333333-3333-4333-8333-333333333333')
on conflict do nothing;

insert into public.courses (id, slug, title, status, level, created_by) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'published-course', 'Published Course', 'published', 'beginner',
   '11111111-1111-4111-8111-111111111111'),
  ('aaaaaaaa-0000-4000-8000-000000000002', 'draft-course', 'Draft Course', 'draft', 'beginner',
   '11111111-1111-4111-8111-111111111111')
on conflict (id) do nothing;

insert into public.course_sections (id, course_id, title, position) values
  ('bbbbbbbb-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', 'Section', 1)
on conflict (id) do nothing;

insert into public.lessons (id, course_id, section_id, title, is_preview, position) values
  ('cccccccc-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001',
   'bbbbbbbb-0000-4000-8000-000000000001', 'Preview Lesson', true, 1),
  ('cccccccc-0000-4000-8000-000000000002', 'aaaaaaaa-0000-4000-8000-000000000001',
   'bbbbbbbb-0000-4000-8000-000000000001', 'Enrolled Lesson', false, 2)
on conflict (id) do nothing;

insert into public.course_enrollments (id, course_id, user_id) values
  ('dddddddd-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001',
   '22222222-2222-4222-8222-222222222222')
on conflict (id) do nothing;

insert into public.groups (id, slug, name, visibility, owner_id) values
  ('eeeeeeee-0000-4000-8000-000000000001', 'public-group', 'Public Group', 'public',
   '33333333-3333-4333-8333-333333333333'),
  ('eeeeeeee-0000-4000-8000-000000000002', 'secret-group', 'Secret Group', 'secret',
   '33333333-3333-4333-8333-333333333333')
on conflict (id) do nothing;

insert into public.group_members (group_id, user_id, member_role) values
  ('eeeeeeee-0000-4000-8000-000000000002', '33333333-3333-4333-8333-333333333333', 'owner')
on conflict do nothing;

insert into public.posts (id, author_id, body, visibility, group_id) values
  ('ffffffff-0000-4000-8000-000000000001', '33333333-3333-4333-8333-333333333333', 'Public post', 'public', null),
  ('ffffffff-0000-4000-8000-000000000002', '33333333-3333-4333-8333-333333333333', 'Followers post', 'followers', null),
  ('ffffffff-0000-4000-8000-000000000003', '33333333-3333-4333-8333-333333333333', 'Secret group post', 'group',
   'eeeeeeee-0000-4000-8000-000000000002')
on conflict (id) do nothing;

insert into public.conversations (id, kind, created_by) values
  ('99999999-0000-4000-8000-000000000001', 'direct', '22222222-2222-4222-8222-222222222222'),
  ('99999999-0000-4000-8000-000000000002', 'direct', '33333333-3333-4333-8333-333333333333')
on conflict (id) do nothing;

insert into public.conversation_members (conversation_id, user_id, member_role) values
  ('99999999-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222', 'owner'),
  ('99999999-0000-4000-8000-000000000001', '33333333-3333-4333-8333-333333333333', 'member'),
  ('99999999-0000-4000-8000-000000000002', '33333333-3333-4333-8333-333333333333', 'owner'),
  ('99999999-0000-4000-8000-000000000002', '44444444-4444-4444-8444-444444444444', 'member')
on conflict do nothing;

insert into public.messages (id, conversation_id, sender_id, body) values
  ('88888888-0000-4000-8000-000000000001', '99999999-0000-4000-8000-000000000001',
   '33333333-3333-4333-8333-333333333333', 'hello member'),
  ('88888888-0000-4000-8000-000000000002', '99999999-0000-4000-8000-000000000002',
   '44444444-4444-4444-8444-444444444444', 'private chat')
on conflict (id) do nothing;

insert into public.labs (id, slug, title, status, difficulty) values
  ('77777777-0000-4000-8000-000000000001', 'sql-injection-basics', 'SQL Injection Basics', 'published', 'easy')
on conflict (id) do nothing;

insert into app_private.lab_flags (lab_id, flag_hash) values
  ('77777777-0000-4000-8000-000000000001', encode(extensions.digest('flag{secret}', 'sha256'), 'hex'))
on conflict (lab_id) do nothing;
