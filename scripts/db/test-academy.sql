\set ON_ERROR_STOP on
-- Academy read-model suite: catalog and outline visibility.
-- Runs after test-rls.sql against the same database.

-- ---------------------------------------------------------------- anon
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select set_config('request.jwt.claim.role', 'anon', false);

select tests.expect('anon sees the published course in the catalog',
  (select count(*) from public.course_catalog() where slug = 'published-course') = 1);

select tests.expect('anon does not see draft courses in the catalog',
  (select count(*) from public.course_catalog() where slug = 'draft-course') = 0);

select tests.expect('anon sees the whole outline before enrolling',
  (select count(*) from public.course_outline('published-course')) = 2);

select tests.expect('outline hides the draft course entirely',
  (select count(*) from public.course_outline('draft-course')) = 0);

select tests.expect('outline of an unknown slug is empty',
  (select count(*) from public.course_outline('no-such-course')) = 0);

select tests.expect('preview lessons are unlocked for anon',
  (select count(*) from public.course_outline('published-course')
   where lesson_title = 'Preview Lesson' and is_locked = false) = 1);

select tests.expect('paid lessons are locked for anon',
  (select count(*) from public.course_outline('published-course')
   where lesson_title = 'Enrolled Lesson' and is_locked = true) = 1);

select tests.expect('anon cannot read any non-preview lesson body',
  (select count(*) from public.lessons where not is_preview) = 0);

reset role;

-- ---------------------------------------------------------------- enrolled member
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', false);
select set_config('request.jwt.claim.role', 'authenticated', false);

select tests.expect('enrolled member sees no locked lessons',
  (select count(*) from public.course_outline('published-course') where is_locked) = 0);

select tests.expect('enrolled member reads the non-preview lesson body',
  (select count(*) from public.lessons where id = 'cccccccc-0000-4000-8000-000000000002') = 1);

select tests.expect('enrolled member sees their own enrollment',
  (select count(*) from public.course_enrollments) = 1);

reset role;

-- ---------------------------------------------------------------- other member
set role authenticated;
select set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', false);
select set_config('request.jwt.claim.role', 'authenticated', false);

select tests.expect('unenrolled member still sees locked lessons',
  (select count(*) from public.course_outline('published-course') where is_locked) = 1);

select tests.expect('unenrolled member cannot read the non-preview body',
  (select count(*) from public.lessons where not is_preview) = 0);

select tests.expect('unenrolled member cannot read another enrollment',
  (select count(*) from public.course_enrollments) = 0);

reset role;

select 'ACADEMY SUITE COMPLETE' as result;
