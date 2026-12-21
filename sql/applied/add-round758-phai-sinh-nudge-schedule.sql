-- Round 758 — weekday nudge in the AR group: public Phái sinh forms waiting 2+ days. Run once in the Supabase SQL editor.
-- Replace <YOUR_VERCEL_URL> (host only, e.g. internal.vieent.com) and <CRON_SECRET> like for the other jobs. 02:15 UTC Mon–Fri = 09:15 Vietnam.
select cron.schedule('tg-phai-sinh-nudge', '15 2 * * 1-5',
  $$ select net.http_get(url := 'https://<YOUR_VERCEL_URL>/api/cron/phai-sinh-nudge', headers := jsonb_build_object('Authorization', 'Bearer <CRON_SECRET>'), timeout_milliseconds := 55000) $$);
select jobname, schedule, active from cron.job where jobname = 'tg-phai-sinh-nudge';
-- UNDO: select cron.unschedule('tg-phai-sinh-nudge');
