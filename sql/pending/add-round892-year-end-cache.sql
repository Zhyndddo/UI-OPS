-- Round 892 — /year-end keeps the last calculated report for everyone (one row per year). Locked table: only the API route (service role) reads / writes it.
create table if not exists public.year_end_cache (
  year int primary key,
  data jsonb not null,
  generated_at timestamptz not null default now(),
  generated_by text not null default ''        -- display name of the person who pressed "Tính lại"
);
alter table public.year_end_cache enable row level security;
revoke all on public.year_end_cache from anon, authenticated;
-- VERIFY: select year, generated_at, generated_by, pg_size_pretty(length(data::text)::bigint) as size from public.year_end_cache;
-- UNDO: drop table public.year_end_cache;
