\set ON_ERROR_STOP on
-- Authorization test suite. Runs against a database with harness + migrations + fixtures.

create or replace function tests.act_as(p_user uuid)
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_user::text, ''), false);
  perform set_config('request.jwt.claim.role', 'authenticated', false);
end;
$$;
grant execute on function tests.act_as(uuid) to authenticated, anon, service_role;

-- Clears the simulated JWT so maintenance steps below run with no end-user
-- identity, the way the service role does.
create or replace function tests.reset_claims()
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', '', false);
  perform set_config('request.jwt.claim.role', 'anon', false);
end;
$$;
grant execute on function tests.reset_claims() to authenticated, anon, service_role;

-- ---------------------------------------------------------------- schema coverage
select tests.expect('every public table has RLS enabled',
  not exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
  ));

select tests.expect('every RLS table has at least one policy',
  not exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
      and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname)
  ));

-- ---------------------------------------------------------------- signup bootstrap
select tests.expect('signup created a profile', exists (
  select 1 from public.profiles where id = '22222222-2222-4222-8222-222222222222' and display_name = 'Mo Member'));
select tests.expect('signup created settings', exists (
  select 1 from public.user_settings where user_id = '22222222-2222-4222-8222-222222222222'));
select tests.expect('signup assigned the member role', exists (
  select 1 from public.user_roles ur join public.roles r on r.id = ur.role_id
  where ur.user_id = '22222222-2222-4222-8222-222222222222' and r.key = 'member'));

-- ---------------------------------------------------------------- member
set role authenticated;
select tests.act_as('22222222-2222-4222-8222-222222222222');

select tests.expect('member reads own profile', (select count(*) from public.profiles where id = auth.uid()) = 1);
select tests.expect('member cannot read a private profile',
  (select count(*) from public.profiles where id = '44444444-4444-4444-8444-444444444444') = 0);
select tests.expect('member reads a public profile',
  (select count(*) from public.profiles where id = '33333333-3333-4333-8333-333333333333') = 1);

do $$
declare n int;
begin
  update public.profiles set display_name = 'hacked' where id = '33333333-3333-4333-8333-333333333333';
  get diagnostics n = row_count;
  perform tests.expect('member cannot update another profile', n = 0);
end $$;

select tests.expect('member cannot write roles table',
  not has_table_privilege('authenticated', 'public.user_roles', 'INSERT'));

do $$
begin
  insert into public.user_roles (user_id, role_id)
  select '22222222-2222-4222-8222-222222222222', id from public.roles where key = 'administrator';
  perform tests.expect('member cannot self-assign a staff role', false);
exception when insufficient_privilege then
  perform tests.expect('member cannot self-assign a staff role', true);
end $$;

select tests.expect('member reads only own settings',
  (select count(*) from public.user_settings) = 1);
select tests.expect('member reads only own notifications',
  (select count(*) from public.notifications where user_id <> auth.uid()) = 0);
select tests.expect('member cannot read subscriptions',
  (select count(*) from public.subscriptions) = 0);
select tests.expect('member cannot read payment webhooks',
  (select count(*) from public.payment_webhooks) = 0);
select tests.expect('member cannot read audit logs',
  (select count(*) from public.audit_logs) = 0);

select tests.expect('member sees published courses only', (
  select count(*) from public.courses where id = 'aaaaaaaa-0000-4000-8000-000000000002') = 0);
select tests.expect('member sees published course', (
  select count(*) from public.courses where id = 'aaaaaaaa-0000-4000-8000-000000000001') = 1);
select tests.expect('enrolled member sees both lessons in the fixture course', (
  select count(*) from public.lessons where course_id = 'aaaaaaaa-0000-4000-8000-000000000001') = 2);

select tests.expect('member sees public and followed posts only', (
  select count(*) from public.posts) = 2);
select tests.expect('member cannot see a secret group', (
  select count(*) from public.groups where id = 'eeeeeeee-0000-4000-8000-000000000002') = 0);
select tests.expect('member sees the public group', (
  select count(*) from public.groups where id = 'eeeeeeee-0000-4000-8000-000000000001') = 1);

select tests.expect('member sees only own conversations', (select count(*) from public.conversations) = 1);
select tests.expect('member sees only own messages', (select count(*) from public.messages) = 1);

do $$
begin
  insert into public.messages (conversation_id, sender_id, body)
  values ('99999999-0000-4000-8000-000000000001', '33333333-3333-4333-8333-333333333333', 'spoofed');
  perform tests.expect('member cannot send as another user', false);
exception when insufficient_privilege then
  perform tests.expect('member cannot send as another user', true);
end $$;

do $$
begin
  insert into public.posts (author_id, body) values ('33333333-3333-4333-8333-333333333333', 'spoofed');
  perform tests.expect('member cannot post as another user', false);
exception when insufficient_privilege then
  perform tests.expect('member cannot post as another user', true);
end $$;

select tests.expect('no flag hashes live in client-visible tables', not exists (
  select 1 from information_schema.columns
  where table_schema = 'public' and column_name in ('flag_hash', 'submitted_flag_hash')));
select tests.expect('client roles have no access to app_private',
  not has_schema_privilege('authenticated', 'app_private', 'USAGE'));
select tests.expect('member cannot write lab attempts',
  not has_table_privilege('authenticated', 'public.lab_attempts', 'INSERT'));
select tests.expect('member cannot write challenge submissions',
  not has_table_privilege('authenticated', 'public.challenge_submissions', 'INSERT'));

insert into public.post_reactions (post_id, user_id, reaction)
values ('ffffffff-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222', 'like')
on conflict (post_id, user_id) do update set reaction = excluded.reaction;
select tests.expect('reaction counter is maintained', (
  select reaction_count from public.posts where id = 'ffffffff-0000-4000-8000-000000000001') = 1);

insert into public.lesson_progress (enrollment_id, lesson_id, user_id, status)
values ('dddddddd-0000-4000-8000-000000000001', 'cccccccc-0000-4000-8000-000000000002',
        '22222222-2222-4222-8222-222222222222', 'completed')
on conflict (enrollment_id, lesson_id) do update set status = excluded.status;
select tests.expect('course progress recalculates', (
  select progress_percent from public.course_enrollments where id = 'dddddddd-0000-4000-8000-000000000001') = 50);

do $$
begin
  delete from storage.objects
   where bucket_id = 'avatars' and name = '22222222-2222-4222-8222-222222222222/me.png';
  insert into storage.objects (bucket_id, name, owner)
  values ('avatars', '22222222-2222-4222-8222-222222222222/me.png', auth.uid());
  perform tests.expect('member uploads into own avatar folder', true);
exception when insufficient_privilege then
  perform tests.expect('member uploads into own avatar folder', false);
end $$;

do $$
begin
  insert into storage.objects (bucket_id, name, owner)
  values ('avatars', '33333333-3333-4333-8333-333333333333/theirs.png', auth.uid());
  perform tests.expect('member cannot upload into another folder', false);
exception when insufficient_privilege then
  perform tests.expect('member cannot upload into another folder', true);
end $$;

-- ---------------------------------------------------------------- non-enrolled user
select tests.act_as('33333333-3333-4333-8333-333333333333');
select tests.expect('non-enrolled user sees only the fixture preview lesson', (
  select count(*) from public.lessons where course_id = 'aaaaaaaa-0000-4000-8000-000000000001') = 1);
select tests.expect('owner sees own secret group', (
  select count(*) from public.groups where id = 'eeeeeeee-0000-4000-8000-000000000002') = 1);
select tests.expect('owner sees own group post', (select count(*) from public.posts) = 3);

-- ---------------------------------------------------------------- admin
select tests.act_as('11111111-1111-4111-8111-111111111111');
select tests.expect('admin sees draft courses', (
  select count(*) from public.courses where status = 'draft') = 1);
select tests.expect('admin cannot read conversations they are not part of',
  (select count(*) from public.conversations) = 0);
select tests.expect('admin can read audit log', has_table_privilege('authenticated', 'public.audit_logs', 'SELECT'));

-- ---------------------------------------------------------------- append-only audit
reset role;
select public.record_audit('11111111-1111-4111-8111-111111111111', 'test.action', 'test', '1');

set role authenticated;
select tests.act_as('11111111-1111-4111-8111-111111111111');
select tests.expect('admin reads the audit log', (select count(*) from public.audit_logs) >= 1);

reset role;
do $$
begin
  update public.audit_logs set action = 'tampered';
  perform tests.expect('audit log cannot be updated', false);
exception when others then
  perform tests.expect('audit log cannot be updated', true);
end $$;

do $$
begin
  delete from public.audit_logs;
  perform tests.expect('audit log cannot be deleted', false);
exception when others then
  perform tests.expect('audit log cannot be deleted', true);
end $$;

-- ---------------------------------------------------------------- last super admin
reset role;
do $$
begin
  delete from public.user_roles ur using public.roles r
  where r.id = ur.role_id and r.key = 'super_administrator'
    and ur.user_id = '11111111-1111-4111-8111-111111111111';
  perform tests.expect('last super administrator is protected', false);
exception when others then
  perform tests.expect('last super administrator is protected', true);
end $$;

-- ---------------------------------------------------------------- self-service write surface
-- Regression tests for the hardening migration. These failed before
-- 20261210101000_harden_client_writes.sql.
set role authenticated;
select tests.act_as('22222222-2222-4222-8222-222222222222');

do $$
begin
  update public.profiles set created_at = '2000-01-01' where id = auth.uid();
  perform tests.expect('member cannot backdate their account', false);
exception when others then
  perform tests.expect('member cannot backdate their account', true);
end $$;

do $$
begin
  update public.profiles set deleted_at = '2020-01-01' where id = auth.uid();
  perform tests.expect('member cannot set their own deletion marker', false);
exception when others then
  perform tests.expect('member cannot set their own deletion marker', true);
end $$;

-- The account function sets deleted_at through the service role. From then on the
-- owner must not be able to clear it, or a deleted account could be revived.
-- The suite is re-runnable, so fixtures are restored immediately afterwards.
update public.profiles set onboarding_completed = true where id = auth.uid();
select tests.expect('member can still update their editable profile columns', exists (
  select 1 from public.profiles
  where id = '22222222-2222-4222-8222-222222222222' and onboarding_completed));
update public.profiles set onboarding_completed = false where id = auth.uid();

reset role;
select tests.reset_claims();
update public.profiles set deleted_at = now() where id = '33333333-3333-4333-8333-333333333333';

set role authenticated;
select tests.act_as('33333333-3333-4333-8333-333333333333');
do $$
begin
  update public.profiles set deleted_at = null where id = auth.uid();
  perform tests.expect('a deactivated account cannot clear its own deleted_at', false);
exception when others then
  perform tests.expect('a deactivated account cannot clear its own deleted_at', true);
end $$;

reset role;
select tests.reset_claims();
-- Restore the fixture so the suite stays re-runnable against the same database.
update public.profiles set deleted_at = null where id = '33333333-3333-4333-8333-333333333333';

-- ---------------------------------------------------------------- anon
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select set_config('request.jwt.claim.role', 'anon', false);
select tests.expect('anon reads published courses', (select count(*) from public.courses) >= 1);
select tests.expect('anon cannot read profiles', (select count(*) from public.profiles) = 0);
select tests.expect('anon cannot read messages', (select count(*) from public.messages) = 0);
select tests.expect('anon reads active plans', (select count(*) from public.plans) >= 3);

reset role;
select tests.reset_claims();

-- Leave the fixtures as we found them so the suite can be re-run against the same
-- database (CI does exactly that when a job is retried).
delete from public.post_reactions
 where post_id = 'ffffffff-0000-4000-8000-000000000001'
   and user_id = '22222222-2222-4222-8222-222222222222';
delete from public.lesson_progress
 where enrollment_id = 'dddddddd-0000-4000-8000-000000000001'
   and lesson_id = 'cccccccc-0000-4000-8000-000000000002';
delete from storage.objects
 where bucket_id = 'avatars' and name = '22222222-2222-4222-8222-222222222222/me.png';

select 'RLS SUITE COMPLETE' as result;
