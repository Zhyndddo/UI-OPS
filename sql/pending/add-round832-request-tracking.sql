-- Round 832 — /newrequest: a stored tracking code (so the public status page can find a request by code + email) and a log of status e-mails.
-- Re-runnable. Needs add-round823-request-submissions.sql first.
alter table public.request_submissions add column if not exists code text;
update public.request_submissions set code = 'RQ-' || upper(left(replace(id::text, '-', ''), 8)) where code is null;
create unique index if not exists request_submissions_code_uq on public.request_submissions (code);
select count(*) as rows_total, count(code) as with_code from public.request_submissions;
