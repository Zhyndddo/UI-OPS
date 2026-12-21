-- Round 817 — "Dừng sản phẩm": Pending / Canceled / Reopen from the product detail page (team lead of AR and above), with an email code.
-- Reuses Round 669's cancelled_at / cancel_reason / cancelled_by (that is what already hides a product from the dashboard, calendar, workstations and Friday)
-- and only adds WHICH kind of stop it is. RUN THIS BEFORE deploying the Round 817 code (the detail page reads hold_status).
alter table public.releases add column if not exists hold_status text;

-- VERIFY: 1 row
select column_name from information_schema.columns where table_schema = 'public' and table_name = 'releases' and column_name = 'hold_status';
-- UNDO: alter table public.releases drop column hold_status;
