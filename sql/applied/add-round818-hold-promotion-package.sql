-- Round 818 — when a product is Pending / Canceled, the Promotion Package field shows PENDING / CANCELED; the old value is kept here and put back on Reopen.
-- Run this BEFORE deploying Round 818 (after add-round817-release-hold.sql).
alter table public.releases add column if not exists hold_prev_promotion_package text;

-- VERIFY (expect one row):
-- select column_name from information_schema.columns where table_schema='public' and table_name='releases' and column_name in ('hold_status','hold_prev_promotion_package') order by 1;
-- UNDO:
-- alter table public.releases drop column if exists hold_prev_promotion_package;
