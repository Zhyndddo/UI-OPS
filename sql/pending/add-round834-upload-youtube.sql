-- Round 834 — "Upload YouTube" ticket (calendar page /tickets/upload-youtube). OPS executes; a new ticket pings the OPS group like the other tickets.
insert into public.ticket_tabs (key, label, segment, status_options, default_status, sort_order, executor_team)
values ('upload_youtube', 'Upload YouTube', 'OPS', array['REQUESTED','PROCESS','COMPLETE','CANCELED'], 'REQUESTED', 0, 'OPS')
on conflict (key) do nothing;
-- UNDO: delete from public.ticket_tabs where key = 'upload_youtube';  (tickets of this tab must be deleted first)
