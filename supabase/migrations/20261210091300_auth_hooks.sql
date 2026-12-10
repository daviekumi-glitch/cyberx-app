-- CyberX foundation: auth hooks, guards and audit plumbing.
-- The auth.users trigger is created last so every table it touches exists.

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function app_private.handle_new_user();

-- Staff cannot be created by self-service: only a super administrator grants staff roles.
create or replace function app_private.guard_role_assignment()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_is_staff boolean;
  v_actor uuid := auth.uid();
begin
  select is_staff into v_is_staff from public.roles where id = new.role_id;

  if v_is_staff and v_actor is not null and not public.has_permission('roles.manage', v_actor) then
    raise exception 'only a super administrator can grant staff roles' using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger user_roles_guard
  before insert or update on public.user_roles
  for each row execute function app_private.guard_role_assignment();

-- A platform must never lose its last super administrator.
create or replace function app_private.guard_last_super_admin()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_role public.app_role;
  v_remaining int;
begin
  select key into v_role from public.roles where id = old.role_id;
  if v_role <> 'super_administrator' then
    return old;
  end if;

  select count(*) into v_remaining
  from public.user_roles ur
  join public.roles r on r.id = ur.role_id
  where r.key = 'super_administrator' and ur.user_id <> old.user_id;

  if v_remaining = 0 then
    raise exception 'cannot remove the last super administrator' using errcode = '42501';
  end if;

  return old;
end;
$$;

create trigger user_roles_last_super_admin
  before delete or update on public.user_roles
  for each row execute function app_private.guard_last_super_admin();

-- Trusted write path for the audit trail (service role / edge functions only).
create or replace function public.record_audit(
  p_actor uuid,
  p_action text,
  p_target_type text default null,
  p_target_id text default null,
  p_metadata jsonb default '{}'::jsonb,
  p_ip inet default null,
  p_user_agent text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id uuid;
begin
  insert into public.audit_logs (actor_id, action, target_type, target_id, metadata, ip, user_agent)
  values (p_actor, p_action, p_target_type, p_target_id, coalesce(p_metadata, '{}'::jsonb), p_ip, p_user_agent)
  returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.record_audit(uuid, text, text, text, jsonb, inet, text) from public, anon, authenticated;

-- Enqueue an in-app notification from trusted code.
create or replace function public.enqueue_notification(
  p_user uuid,
  p_type public.notification_type,
  p_title text,
  p_body text default null,
  p_data jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id uuid;
  v_enabled boolean;
begin
  select coalesce(np.in_app, true) into v_enabled
  from public.notification_preferences np where np.user_id = p_user;
  if v_enabled is false then
    return null;
  end if;

  insert into public.notifications (user_id, type, title, body, data)
  values (p_user, p_type, p_title, p_body, coalesce(p_data, '{}'::jsonb))
  returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.enqueue_notification(uuid, public.notification_type, text, text, jsonb)
  from public, anon, authenticated;

-- Keep course progress in sync from lesson completion.
create or replace function app_private.recalculate_course_progress()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_total int;
  v_done int;
  v_course uuid;
begin
  select e.course_id into v_course from public.course_enrollments e where e.id = new.enrollment_id;
  select count(*) into v_total from public.lessons where course_id = v_course;
  select count(*) into v_done from public.lesson_progress
    where enrollment_id = new.enrollment_id and status = 'completed';

  update public.course_enrollments
     set progress_percent = case when v_total = 0 then 0 else round((v_done::numeric / v_total) * 100) end,
         last_activity_at = now(),
         status = case when v_total > 0 and v_done >= v_total then 'completed' else status end,
         completed_at = case when v_total > 0 and v_done >= v_total then coalesce(completed_at, now()) else null end
   where id = new.enrollment_id;

  return null;
end;
$$;

create trigger lesson_progress_recalculate
  after insert or update of status on public.lesson_progress
  for each row execute function app_private.recalculate_course_progress();
