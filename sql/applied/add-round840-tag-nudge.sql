-- Round 840 — Friday asks a linked person (once an hour, opt-in) whether to remind them of group messages that tagged them
-- in the last 60 min and that they have not answered. Service-role only. Idempotent.
create table if not exists public.tg_mentions (
  id bigserial primary key,
  chat_id text not null,
  thread_id bigint,
  msg_id bigint not null,
  from_name text,
  text text,
  url text,
  tagged_profile_id uuid not null references public.profiles(id) on delete cascade,
  tagged_tg_user_id bigint,
  status text not null default 'open' check (status in ('open','answered','dismissed')),
  asked_at timestamptz,
  created_at timestamptz not null default now(),
  unique (chat_id, msg_id, tagged_profile_id)
);
create index if not exists tg_mentions_open on public.tg_mentions (tagged_profile_id, status, created_at);
alter table public.tg_mentions enable row level security;
revoke all on public.tg_mentions from anon, authenticated;
alter table public.tg_links add column if not exists tag_nudge boolean not null default false;   -- opt-in: /tagnhac in the private chat
-- keep 14 days
create or replace function public.tg_mentions_purge() returns void language sql security definer set search_path = public as
$$ delete from public.tg_mentions where created_at < now() - interval '14 days'; $$;
revoke all on function public.tg_mentions_purge() from public, anon, authenticated;
select cron.schedule('tg-mentions-purge', '20 20 * * *', $$ select public.tg_mentions_purge(); $$);

-- hourly nudge (replace <YOUR_VERCEL_URL> and <CRON_SECRET> like the other cron SQLs, then run)
select cron.schedule('tg-tag-nudge', '5 * * * *',
  $$ select net.http_get(url := 'https://<YOUR_VERCEL_URL>/api/cron/tag-nudge', headers := jsonb_build_object('Authorization', 'Bearer <CRON_SECRET>')); $$);
-- UNDO: select cron.unschedule('tg-tag-nudge'); select cron.unschedule('tg-mentions-purge'); drop table public.tg_mentions; alter table public.tg_links drop column tag_nudge;
