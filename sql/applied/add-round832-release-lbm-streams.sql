-- Round 832 — LabelMaster stream totals per release for the year-end report (top products of the year, "Stream" and "Short" separately).
-- Filled from /year-end by the dev (button "Lấy top stream từ LabelMaster": preview first, then save). Only top 100 per run exist on LBM's side.
-- Nothing on the releases table is changed. RLS on, no policies (server only). Re-runnable.
create table if not exists public.release_lbm_streams (
  release_id uuid not null references public.releases(id) on delete cascade,
  year int not null,
  content_type text not null check (content_type in ('Stream', 'Short')),
  streams bigint not null default 0,
  premium_streams bigint,
  rank int,
  lbm_product_id bigint,
  fetched_at timestamptz not null default now(),
  primary key (release_id, year, content_type)
);
alter table public.release_lbm_streams enable row level security;
select count(*) as rows_now from public.release_lbm_streams;
