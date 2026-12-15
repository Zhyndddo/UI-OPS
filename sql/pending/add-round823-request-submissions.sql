-- Round 823 — public "Gửi yêu cầu" form (/newrequest): Manual claim / Gỡ bài / Khác. Stored here until AR turns each one into a ticket.
-- Service role only (RLS on, no policies). Re-runnable.
create table if not exists public.request_submissions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  status text not null default 'new' check (status in ('new','ticket','rejected')),
  kind text not null,                  -- a key of REQUEST_KINDS (lib/requestForm.js)
  sender_name text not null,
  sender_role text,
  contact_email text not null,
  label text not null,
  payload jsonb not null,
  ticket_id uuid,
  handled_by text,
  handled_at timestamptz,
  reject_reason text
);
create index if not exists request_submissions_status_time on public.request_submissions (status, created_at desc);
alter table public.request_submissions enable row level security;
revoke all on public.request_submissions from anon, authenticated;
grant all on public.request_submissions to service_role;
alter table public.request_submissions drop constraint if exists request_submissions_kind_check;   -- Round 824: more kinds than the first three
select count(*) as submissions from public.request_submissions;
