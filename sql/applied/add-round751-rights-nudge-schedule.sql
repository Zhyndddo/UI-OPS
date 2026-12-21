-- Round 751 — weekly Friday nudge in the AR group: products with no rights declaration. Run once in the Supabase SQL editor.
-- Replace <YOUR_VERCEL_URL> (host only, e.g. internal.vieent.com) and <CRON_SECRET> like for the recap jobs. 02:00 UTC Monday = 09:00 Vietnam.
select cron.schedule('tg-rights-nudge', '0 2 * * 1',
  $$ select net.http_get(url := 'https://<YOUR_VERCEL_URL>/api/cron/rights-nudge', headers := jsonb_build_object('Authorization', 'Bearer <CRON_SECRET>'), timeout_milliseconds := 55000) $$);
select jobname, schedule, active from cron.job where jobname = 'tg-rights-nudge';
-- UNDO: select cron.unschedule('tg-rights-nudge');
