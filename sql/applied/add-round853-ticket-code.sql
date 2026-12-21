-- Round 853 — a code for every ticket: TK-XXXXXXXX = first 8 hex characters of the id (same value the app computes in lib/ticketCode.js).
-- Generated column, so old tickets get it too and it can never drift from the id. Re-runnable.
alter table public.tickets add column if not exists code text generated always as ('TK-' || upper(left(replace(id::text, '-', ''), 8))) stored;
create index if not exists tickets_code_idx on public.tickets (code);
select count(*) as tickets, count(distinct code) as distinct_codes from public.tickets;   -- distinct_codes should equal tickets
