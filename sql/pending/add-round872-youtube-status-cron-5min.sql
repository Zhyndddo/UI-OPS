-- Round 872 — the Upload YouTube status check now only looks at links whose date + time has been reached (lib/youtubeUploadServer.js isDueNow),
-- so it can run often at no cost: when nothing is due it does nothing (no YouTube call). Every 5 minutes means a link is checked within ~5 min of its scheduled time
-- (the old hourly job could be up to an hour late). Replace <CRON_SECRET> with the same secret as the other cron jobs. Safe to re-run.
select cron.unschedule('youtube-upload-status') where exists (select 1 from cron.job where jobname = 'youtube-upload-status');
select cron.schedule('youtube-upload-status', '*/5 * * * *',
  $$ select net.http_get(url := 'https://internal.vieent.com/api/cron/youtube-upload-status', headers := jsonb_build_object('Authorization', 'Bearer <CRON_SECRET>'), timeout_milliseconds := 55000) $$);
-- VERIFY:  select jobname, schedule from cron.job where jobname = 'youtube-upload-status';
--          select status, return_message from cron.job_run_details where jobid = (select jobid from cron.job where jobname = 'youtube-upload-status') order by start_time desc limit 5;
-- BACK TO HOURLY: select cron.unschedule('youtube-upload-status'); then run sql/applied/add-round834-youtube-status-cron.sql again.
