-- Round 764 — copies Drive links of public Phái sinh forms into the form's Drive folder. Run once in the Supabase SQL editor (after pasting drive-webhook-v17.gs as a new version).
-- Replace <YOUR_VERCEL_URL> (host only) and <CRON_SECRET> like for the other jobs. Every 2 minutes; it does nothing when no form is waiting.
select cron.schedule('phai-sinh-pull', '*/2 * * * *',
  $$ select net.http_get(url := 'https://<YOUR_VERCEL_URL>/api/cron/phai-sinh-pull', headers := jsonb_build_object('Authorization', 'Bearer <CRON_SECRET>'), timeout_milliseconds := 58000) $$);
select jobname, schedule, active from cron.job where jobname = 'phai-sinh-pull';
-- UNDO: select cron.unschedule('phai-sinh-pull');
