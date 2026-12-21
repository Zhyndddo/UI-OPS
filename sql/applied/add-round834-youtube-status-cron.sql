-- Round 834 — checks every hour that each Upload YouTube video still has the right status (public / premiere / hidden / not public).
-- Replace <CRON_SECRET> with the same secret as the other cron jobs. Needs YOUTUBE_API_KEY in Vercel for exact statuses (without it the check uses YouTube's public oEmbed and can only tell "public-ish" from "not public").
select cron.schedule('youtube-upload-status', '7 * * * *',
  $$ select net.http_get(url := 'https://internal.vieent.com/api/cron/youtube-upload-status', headers := jsonb_build_object('Authorization', 'Bearer <CRON_SECRET>'), timeout_milliseconds := 55000) $$);
-- VERIFY:  select status, return_message from cron.job_run_details where jobid = (select jobid from cron.job where jobname = 'youtube-upload-status') order by start_time desc limit 5;
-- STOP:    select cron.unschedule('youtube-upload-status');
