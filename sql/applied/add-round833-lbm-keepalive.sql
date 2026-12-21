-- Round 833 — keep the LabelMaster connection of the daily catalog run alive (every 30 minutes, around the clock).
-- Replace <CRON_SECRET> with the same secret used for the other cron jobs (do not paste it anywhere else).
select cron.schedule('lbm-keepalive', '*/30 * * * *',
  $$ select net.http_get(url := 'https://internal.vieent.com/api/cron/lbm-keepalive', headers := jsonb_build_object('Authorization', 'Bearer <CRON_SECRET>'), timeout_milliseconds := 30000) $$);
-- VERIFY (after a few minutes):  select status, return_message from cron.job_run_details where jobid = (select jobid from cron.job where jobname = 'lbm-keepalive') order by start_time desc limit 5;
-- To stop it:  select cron.unschedule('lbm-keepalive');
