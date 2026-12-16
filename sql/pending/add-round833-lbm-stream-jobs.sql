-- Round 833 — remember the LabelMaster stream-report jobs so /year-end can resume after a reload and show how fresh the saved numbers are.
create table if not exists lbm_stream_jobs (
  id uuid primary key default gen_random_uuid(),
  year int not null,
  keys jsonb not null,
  started_by uuid,
  started_at timestamptz not null default now(),
  saved_at timestamptz
);
create index if not exists lbm_stream_jobs_year_idx on lbm_stream_jobs (year, started_at desc);
alter table lbm_stream_jobs enable row level security;
