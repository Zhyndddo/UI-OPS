-- Round 809 — "who changed what" log for releases. ONE ROW PER RELEASE PER DAY (Vietnam day); inside it one small entry per field:
--   { "<field>": { "by": <profiles.id | null>, "at": "HH:MM" (last change), "n": <times that day> } }
-- A tag turned on / off is its own entry: "+INDIE" / "-INDIE". No values are stored (keeps it short); nothing to change in app code, the DB does it.
-- "by" is null when the write did not come from a signed-in person (server routes, SQL editor, backfills) — the page shows that as "hệ thống / server".
-- Run the whole file once in Supabase.

create table if not exists public.release_change_log (
  release_id uuid not null references public.releases(id) on delete cascade,
  day date not null,
  changes jsonb not null default '{}'::jsonb,
  primary key (release_id, day)
);
alter table public.release_change_log enable row level security;   -- no policies: only the server (service role) reads it, the trigger below writes it

create or replace function public.log_release_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  who uuid;
  d date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  t text := to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI');
  o jsonb := to_jsonb(OLD);
  n jsonb := to_jsonb(NEW);
  skip text[] := array['updated_at', 'published_at', 'tags'];
  keys text[] := '{}';
  k text;
begin
  select p.id into who from public.profiles p where p.auth_id = auth.uid() limit 1;

  for k in select key from jsonb_each(n) loop
    if not (k = any(skip)) and (n -> k) is distinct from (o -> k) then keys := keys || k; end if;
  end loop;
  -- tags: one entry per tag switched on (+) or off (-); the private "_subteam_migrated" marker is ignored
  for k in select x from unnest(coalesce(NEW.tags, '{}')) x where x <> '_subteam_migrated' and not (x = any (coalesce(OLD.tags, '{}'))) loop keys := keys || ('+' || k); end loop;
  for k in select x from unnest(coalesce(OLD.tags, '{}')) x where x <> '_subteam_migrated' and not (x = any (coalesce(NEW.tags, '{}'))) loop keys := keys || ('-' || k); end loop;

  if coalesce(array_length(keys, 1), 0) = 0 then return NEW; end if;

  insert into public.release_change_log (release_id, day) values (NEW.id, d) on conflict do nothing;
  foreach k in array keys loop
    update public.release_change_log
       set changes = jsonb_set(changes, array[k], jsonb_build_object('by', who, 'at', t, 'n', coalesce((changes -> k ->> 'n')::int, 0) + 1), true)
     where release_id = NEW.id and day = d;
  end loop;
  return NEW;
exception when others then
  return NEW;   -- the log must never block a save
end $$;

drop trigger if exists trg_log_release_change on public.releases;
create trigger trg_log_release_change after update on public.releases for each row execute function public.log_release_change();

-- Optional tidy-up if you ever want it (rows are tiny, not needed yet):
--   delete from public.release_change_log where day < current_date - 400;
-- To switch the log off:  drop trigger trg_log_release_change on public.releases;
