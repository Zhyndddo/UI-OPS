-- Round 752 — Kworb Vietnam crawl: run log (one row per real refresh, cron or button) so the page can show "last successful run".
-- Run once in the Supabase SQL editor. Re-runnable. The server (service role) writes; signed-in users can read.
create table if not exists public.kworb_vn_runs (
  id bigserial primary key,
  ran_at timestamptz not null default now(),
  source text not null default 'cron' check (source in ('cron','manual')),
  ok boolean not null,
  summary jsonb,
  error text
);
create index if not exists kworb_vn_runs_ran_at on public.kworb_vn_runs (ran_at desc);
alter table public.kworb_vn_runs enable row level security;
drop policy if exists kworb_runs_sel on public.kworb_vn_runs;
create policy kworb_runs_sel on public.kworb_vn_runs for select to authenticated using (true);
revoke all on public.kworb_vn_runs from public, anon, authenticated;
grant select on public.kworb_vn_runs to authenticated;
grant all on public.kworb_vn_runs to service_role;
grant usage, select on sequence public.kworb_vn_runs_id_seq to service_role;

-- keep 90 days
delete from public.kworb_vn_runs where ran_at < now() - interval '90 days';

-- check (read-only): the table exists
select count(*) as runs_logged from public.kworb_vn_runs;
