-- Round 791 — Friday notice when the executor adds / changes Link Share or Smartlink, sent 3 minutes after the LAST edit.
-- Needs the Round 786 table ticket_notice_config (url + secret of the app). Run once in the Supabase SQL editor.
-- UNDO: drop trigger trg_link_notice_enqueue on public.releases; select cron.unschedule('link-notice-sweep');

create table if not exists public.release_link_notice_outbox (
  id bigint generated always as identity primary key,
  release_id uuid not null,
  kind text not null check (kind in ('link_share','smartlink')),
  value text,
  status text not null default 'pending',     -- pending | sending | sent | skipped | failed
  attempts int not null default 0,
  error text,
  due_at timestamptz not null default now() + interval '3 minutes',
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create unique index if not exists release_link_notice_one_pending on public.release_link_notice_outbox (release_id, kind) where status = 'pending';
create index if not exists release_link_notice_due on public.release_link_notice_outbox (status, due_at);
alter table public.release_link_notice_outbox enable row level security;   -- no policies: server (service role) only

create or replace function public.enqueue_link_notice() returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    if coalesce(btrim(new.link_share), '') <> '' and (tg_op = 'INSERT' or new.link_share is distinct from old.link_share) then
      insert into release_link_notice_outbox (release_id, kind, value, due_at) values (new.id, 'link_share', new.link_share, now() + interval '3 minutes')
        on conflict (release_id, kind) where status = 'pending' do update set value = excluded.value, due_at = now() + interval '3 minutes';
    end if;
    if coalesce(btrim(new.smartlink), '') <> '' and (tg_op = 'INSERT' or new.smartlink is distinct from old.smartlink) then
      insert into release_link_notice_outbox (release_id, kind, value, due_at) values (new.id, 'smartlink', new.smartlink, now() + interval '3 minutes')
        on conflict (release_id, kind) where status = 'pending' do update set value = excluded.value, due_at = now() + interval '3 minutes';
    end if;
  exception when others then
    null;   -- a notice problem must never block saving a product
  end;
  return new;
end $$;

drop trigger if exists trg_link_notice_enqueue on public.releases;
create trigger trg_link_notice_enqueue after insert or update of link_share, smartlink on public.releases
  for each row execute function public.enqueue_link_notice();

-- every minute: only calls the app when something is due
select cron.schedule('link-notice-sweep', '* * * * *', $$
  select net.http_post(url := replace(c.url, 'ticket-notice', 'link-notice'), headers := jsonb_build_object('Authorization', 'Bearer ' || c.secret, 'Content-Type', 'application/json'), body := '{}'::jsonb, timeout_milliseconds := 55000)
  from ticket_notice_config c where c.id = 1 and exists (select 1 from release_link_notice_outbox where status = 'pending' and due_at <= now());
$$);

-- VERIFY:  select * from release_link_notice_outbox order by id desc limit 10;
--          select status, return_message from cron.job_run_details order by start_time desc limit 5;
