-- Round 807 — automatic daily catalog from LabelMaster report 497 (replaces the manual CSV upload on /full-catalog).
-- Run STEP 1 once in Supabase. STEP 2 (pg_cron) is what makes it run by itself; fill in your URL + CRON_SECRET like round 601.

-- STEP 1 — run state (one row) + a stamp on every catalog row so tracks that left the report can be removed
create table if not exists public.lbm_catalog_run (
  id int primary key default 1 check (id = 1),
  service_profile_id uuid,            -- whose LabelMaster connection the cron uses (set from /full-catalog: "Use my connection")
  day date,                           -- Vietnam day of the run
  stage text not null default 'idle', -- idle | reading | done | error
  report_id int,
  completed_date timestamptz,         -- LBM report version being read
  run_no bigint,
  byte_offset bigint not null default 0,
  total_bytes bigint,
  header jsonb,
  expected int,                       -- totalRecords of the report
  rows_ok int not null default 0,
  added int not null default 0,
  updated int not null default 0,
  unchanged int not null default 0,
  no_isrc int not null default 0,
  attempts int not null default 0,
  last_error text,
  alerted_key text,
  lock_until timestamptz,
  started_at timestamptz,
  finished_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.lbm_catalog_run enable row level security;   -- no policies: only the server (service role) reads / writes it
alter table public.full_catalog add column if not exists seen_run bigint;

-- STEP 2 — runs the ingest every 10 minutes between 08:00 and 10:50 Vietnam time (01:00-03:50 UTC); it does nothing once today is done.
-- (Vercel also calls it once a day at 02:30 UTC as a backup, see vercel.json.)
-- select cron.schedule('lbm-catalog-ingest', '*/10 1-3 * * *',
--   $$ select net.http_get(url := 'https://internal.vieent.com/api/cron/lbm-catalog', headers := jsonb_build_object('Authorization', 'Bearer <CRON_SECRET>'), timeout_milliseconds := 65000) $$);
-- To stop it:  select cron.unschedule('lbm-catalog-ingest');
