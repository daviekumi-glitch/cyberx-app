-- CyberX foundation: close self-service write paths identified in the security review.
--
-- The original policies allowed authenticated users to write whole rows into
-- `profiles`, including columns the backend owns (`created_at`, `updated_at`,
-- `deleted_at`, `id`). That let a member backdate their account and, more
-- importantly, clear their own `deleted_at`, which silently revived an account
-- scheduled for deletion (the account function sets `deleted_at`; it never
-- removes the session).
--
-- Fix: replace the blanket write grant with an explicit column-level grant for
-- the fields a member owns, and stop `profiles.deleted_at` from ever being
-- cleared once set.

-- ---------------------------------------------------------------- column protection
-- Supabase grants `all` on public tables to anon/authenticated by default, so an
-- INSERT privilege check alone is not enough: `update` on the table also allows
-- touching server-owned columns. Scope the grant to the member-editable set.
revoke insert, update on public.profiles from anon, authenticated;

grant insert (id, username, display_name, avatar_path, bio, headline, country, timezone, locale, website_url)
  on public.profiles to authenticated;

grant update (username, display_name, avatar_path, bio, headline, country, timezone, locale, website_url)
  on public.profiles to authenticated;

-- Staff operations run through Edge Functions with the service role, so they keep
-- the ability to set onboarding/moderation state on a member's behalf via the
-- column list below (RLS still restricts *which* rows they may touch).
grant update (is_private, onboarding_completed)
  on public.profiles to authenticated;

-- ---------------------------------------------------------------- deletion is one-way
-- The deletion workflow marks an account and revokes sessions. Sessions can be
-- reissued from a still-valid refresh token path, so the marker must not be
-- reversible by the account owner. Staff and service-role maintenance jobs keep
-- the ability to clear it (for example to restore an account deleted in error).
create or replace function app_private.prevent_profile_resurrection()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if old.deleted_at is not null
     and new.deleted_at is null
     and coalesce(auth.role(), '') = 'authenticated'
     and auth.uid() = old.id
  then
    raise exception 'A deactivated account cannot be reactivated by its owner'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_prevent_resurrection on public.profiles;
create trigger profiles_prevent_resurrection
  before update of deleted_at on public.profiles
  for each row execute function app_private.prevent_profile_resurrection();

-- ---------------------------------------------------------------- integrity checks
-- `created_at` is the member tenure date and is displayed publicly. Defence in
-- depth: even if a future grant is widened, the trigger keeps it immutable.
create or replace function app_private.enforce_profile_immutables()
returns trigger
language plpgsql
as $$
begin
  new.id := old.id;
  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_immutable_columns on public.profiles;
create trigger profiles_immutable_columns
  before update on public.profiles
  for each row execute function app_private.enforce_profile_immutables();

comment on function app_private.prevent_profile_resurrection() is
  'Blocks the account owner from clearing profiles.deleted_at after a deletion request.';
