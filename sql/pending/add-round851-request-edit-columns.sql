-- Round 851 — /newrequest: a partner can edit a request (code + e-mail) until AR takes it. Track when / how often.
alter table public.request_submissions add column if not exists updated_at timestamptz;
alter table public.request_submissions add column if not exists edit_count integer not null default 0;
select count(*) as submissions from public.request_submissions;
