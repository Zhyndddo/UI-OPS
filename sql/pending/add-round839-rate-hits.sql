-- Round 839 — the public forms' "too many requests" brake now lives in the database, so it holds across all server instances (it used to be in memory, per instance).
-- Safe to re-run. The app keeps working (falls back to the old in-memory brake) until this is run.
create table if not exists public.rate_hits (
  id bigserial primary key,
  key text not null,
  at timestamptz not null default now()
);
create index if not exists rate_hits_key_at_idx on public.rate_hits (key, at desc);
alter table public.rate_hits enable row level security;   -- only the server (service role) reads / writes it
-- clean-up (the app also purges rows older than 1 day now and then): delete from public.rate_hits where at < now() - interval '1 day';
-- UNDO: drop table public.rate_hits;
