-- Round 831 — "who touched LabelMaster" log, kept on OUR side (LabelMaster cannot attribute a server key to a person).
-- ONE ROW PER PERSON PER RELEASE PER DAY (Vietnam day). Inside it one small entry per kind of action:
--   { "<action>": { "n": <times>, "ok": <succeeded>, "fail": <failed>, "at": "HH:MM" (last time) } }
-- No values are stored (keeps it short). actor is null for system jobs (cron). via = "oauth" (the person's own LBM sign-in) | "api_key" (server key, later) | "system".
-- Run the whole file once in Supabase. Safe to re-run.

create table if not exists public.lbm_api_log (
  key text primary key,                         -- day | actor | release  (built by the app, so null actor / release still gives one row)
  day date not null,
  actor uuid references public.profiles(id) on delete set null,
  release_id uuid references public.releases(id) on delete set null,
  lbm_product_id bigint,
  via text not null default 'oauth',
  entries jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create index if not exists lbm_api_log_day_idx on public.lbm_api_log (day desc);
create index if not exists lbm_api_log_actor_idx on public.lbm_api_log (actor, day desc);
alter table public.lbm_api_log enable row level security;   -- no policies: only the server (service role) reads and writes it

-- Optional tidy-up (rows are tiny, not needed yet):
--   delete from public.lbm_api_log where day < current_date - 400;
