
-- Round 729 — (1) a Super admin may set second/extra teams like a dev, (2) sub-teams become TAGS (profiles.subteams text[]).
-- Needs add-round678b-superadmin-teams-guards.sql (segments_extra column) to have run first. Safe to run twice.

alter table public.profiles add column if not exists subteams text[] not null default '{}';

-- carry the old single sub-team over once (profiles.subteam stays as a legacy mirror = first tag, so nothing breaks while pages are deployed)
update public.profiles set subteams = array[subteam] where subteam is not null and subteam <> '' and coalesce(array_length(subteams, 1), 0) = 0;

-- second / extra teams: a dev OR a Super admin (was: dev only)
create or replace function public.profiles_guard_r607() returns trigger
language plpgsql security definer set search_path = public as $$
declare arole text;
begin
  if auth.uid() is null then return new; end if;   -- SQL editor / service key
  if new.segment2 is distinct from old.segment2 or new.segments_extra is distinct from old.segments_extra then
    select role::text into arole from profiles where auth_id = auth.uid() limit 1;
    if arole is null or arole not in ('dev', 'superadmin') then
      raise exception 'Only a dev or a Super admin can set a second or extra team' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists trg_profiles_guard_r607 on profiles;
create trigger trg_profiles_guard_r607 before update on profiles
  for each row execute function public.profiles_guard_r607();

-- round-556 profile guard (only if that baseline is installed): subteams counts as a sensitive field exactly like the old subteam
do $do$
begin
  if to_regprocedure('public.profiles_guard_r556()') is not null then
    execute $f$
    create or replace function public.profiles_guard_r556() returns trigger
    language plpgsql security definer set search_path = public as $b$
    declare
      uid uuid := auth.uid();
      arole text;
      jwt_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
      sensitive boolean;
    begin
      if uid is null then return new; end if;
      sensitive := new.role is distinct from old.role or new.segment is distinct from old.segment or new.email is distinct from old.email
                or new.auth_id is distinct from old.auth_id or new.subteam is distinct from old.subteam
                or new.subteams is distinct from old.subteams;
      if not sensitive then return new; end if;
      if old.auth_id is null and new.auth_id = uid and lower(old.email) = jwt_email
         and new.role is not distinct from old.role and new.segment is not distinct from old.segment
         and new.email is not distinct from old.email and new.subteam is not distinct from old.subteam
         and new.subteams is not distinct from old.subteams then
        return new;
      end if;
      select role::text into arole from profiles where auth_id = uid limit 1;
      if arole = 'dev' then return new; end if;
      if arole in ('admin', 'superadmin') then
        if new.auth_id is distinct from old.auth_id or new.email is distinct from old.email then
          raise exception 'Email and login link are changed through the admin API only' using errcode = '42501';
        end if;
        if new.role::text = 'dev' or old.role::text = 'dev' then
          raise exception 'Only a dev can change a dev account' using errcode = '42501';
        end if;
        if new.role is distinct from old.role and (new.role::text = 'superadmin' or old.role::text = 'superadmin') then
          raise exception 'Only a dev can make or change a Super admin' using errcode = '42501';
        end if;
        return new;
      end if;
      raise exception 'Only an admin can change role, team, subteam or email' using errcode = '42501';
    end $b$;
    $f$;
  end if;
end $do$;

-- VERIFY: select name, subteam, subteams from profiles where subteam is not null;
-- UNDO: alter table public.profiles drop column subteams;  (re-run add-round678b to restore the dev-only second-team guard)
