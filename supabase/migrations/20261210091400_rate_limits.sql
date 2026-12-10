-- CyberX foundation: server-side rate limiting for trusted operations.
-- Counters live in app_private so client roles can never read or reset them.

create table if not exists app_private.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  count int not null default 0
);

revoke all on app_private.rate_limits from public;

create or replace function app_private.consume_rate_limit(
  p_key text,
  p_limit int,
  p_window_seconds int
)
returns table (allowed boolean, remaining int, reset_at timestamptz)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_row app_private.rate_limits;
  v_now timestamptz := now();
begin
  insert into app_private.rate_limits (key) values (p_key) on conflict (key) do nothing;

  select * into v_row from app_private.rate_limits where key = p_key for update;

  if v_row.window_start + make_interval(secs => p_window_seconds) <= v_now then
    update app_private.rate_limits
       set window_start = v_now, count = 1
     where key = p_key
     returning * into v_row;
    return query select true, greatest(p_limit - 1, 0), v_row.window_start + make_interval(secs => p_window_seconds);
    return;
  end if;

  if v_row.count >= p_limit then
    return query select false, 0, v_row.window_start + make_interval(secs => p_window_seconds);
    return;
  end if;

  update app_private.rate_limits set count = count + 1 where key = p_key returning * into v_row;
  return query select true, greatest(p_limit - v_row.count, 0), v_row.window_start + make_interval(secs => p_window_seconds);
end;
$$;

revoke all on function app_private.consume_rate_limit(text, int, int) from public, anon, authenticated;
grant execute on function app_private.consume_rate_limit(text, int, int) to service_role;

-- Trusted wrapper so edge functions can call it through PostgREST's public schema.
create or replace function public.consume_rate_limit(p_key text, p_limit int, p_window_seconds int)
returns table (allowed boolean, remaining int, reset_at timestamptz)
language sql
security definer
set search_path = public, pg_temp
as $$
  select * from app_private.consume_rate_limit(p_key, p_limit, p_window_seconds);
$$;

revoke all on function public.consume_rate_limit(text, int, int) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, int, int) to service_role;
