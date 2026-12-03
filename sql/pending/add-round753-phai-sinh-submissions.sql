-- Round 753 — public Phái sinh form (/newphaisinh): every submission is stored here until AR turns it into tickets.
-- Service role only (RLS on, no policies): the browser never reads or writes this table. Re-runnable.
create table if not exists public.phai_sinh_submissions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  status text not null default 'new' check (status in ('new','ticket','rejected')),
  sender_name text not null,
  sender_role text,
  contact_email text not null,
  label text not null,
  original_title text not null,
  original_artist text not null,
  payload jsonb not null,              -- everything the sender filled in (original, tracks, ticks, language)
  ticket_ids uuid[] not null default '{}',
  handled_by text,
  handled_at timestamptz,
  reject_reason text
);
create index if not exists phai_sinh_submissions_status_time on public.phai_sinh_submissions (status, created_at desc);
alter table public.phai_sinh_submissions enable row level security;
revoke all on public.phai_sinh_submissions from anon, authenticated;
grant all on public.phai_sinh_submissions to service_role;

-- check (read-only)
select count(*) as submissions from public.phai_sinh_submissions;
