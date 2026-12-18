-- Round 851 — /newrequest: a partner can edit a request (code + e-mail) until AR takes it. Track when / how often.
alter table public.request_submissions add column if not exists updated_at timestamptz;
alter table public.request_submissions add column if not exists edit_count integer not null default 0;
select count(*) as submissions from public.request_submissions;

-- Round 852 — same two columns for the Phái sinh form (/newphaisinh) so a sender can edit a sent form with its code (PS-XXXXXXXX).
alter table public.phai_sinh_submissions add column if not exists updated_at timestamptz;
alter table public.phai_sinh_submissions add column if not exists edit_count integer not null default 0;
