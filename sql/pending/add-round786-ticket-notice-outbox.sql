-- Round 786 — Telegram notice for every ticket (new / completed / reopened), instant + 1-minute safety sweeper.
-- Run once in the Supabase SQL editor. Replace <CRON_SECRET> (the Vercel env CRON_SECRET) ONLY in the SQL editor, never in chat.
-- UNDO: drop trigger trg_ticket_notice_enqueue on public.tickets; select cron.unschedule('ticket-notice-sweep');

create extension if not exists pg_net;
create extension if not exists pg_cron;

create table if not exists public.ticket_notice_config (id int primary key default 1 check (id = 1), url text not null, secret text not null);
alter table public.ticket_notice_config enable row level security;   -- no policies: only the DB functions / service role read it
insert into public.ticket_notice_config (id, url, secret) values (1, 'https://internal.vieent.com/api/cron/ticket-notice', '<CRON_SECRET>')
  on conflict (id) do update set url = excluded.url, secret = excluded.secret;

create table if not exists public.ticket_notice_outbox (
  id bigint generated always as identity primary key,
  ticket_id uuid not null,
  event text not null,                       -- create | complete | reopen
  prev_status text, new_status text,
  status text not null default 'pending',    -- pending | sending | sent | skipped | failed
  attempts int not null default 0,
  error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index if not exists ticket_notice_outbox_pending on public.ticket_notice_outbox (status, id);
alter table public.ticket_notice_outbox enable row level security;

create or replace function public.enqueue_ticket_notice() returns trigger language plpgsql security definer set search_path = public as $$
declare ev text; opts text[]; pi int; ni int; cfg record;
begin
  begin
    if tg_op = 'INSERT' then
      ev := 'create';
    elsif new.status is distinct from old.status and new.deleted_at is null then
      if new.status = 'COMPLETE' then ev := 'complete';
      else
        select status_options into opts from ticket_tabs where id = new.tab_id;
        pi := array_position(opts, old.status); ni := array_position(opts, new.status);
        if pi is not null and ni is not null and ni < pi then ev := 'reopen'; end if;
      end if;
    end if;
    if ev is null then return new; end if;
    insert into ticket_notice_outbox (ticket_id, event, prev_status, new_status)
      values (new.id, ev, case when tg_op = 'UPDATE' then old.status end, new.status);
    select url, secret into cfg from ticket_notice_config where id = 1;
    if found then
      perform net.http_post(url := cfg.url, headers := jsonb_build_object('Authorization', 'Bearer ' || cfg.secret, 'Content-Type', 'application/json'), body := '{}'::jsonb, timeout_milliseconds := 55000);
    end if;
  exception when others then
    null;   -- a notice problem must never block saving a ticket
  end;
  return new;
end $$;

drop trigger if exists trg_ticket_notice_enqueue on public.tickets;
create trigger trg_ticket_notice_enqueue after insert or update of status on public.tickets
  for each row execute function public.enqueue_ticket_notice();

-- safety sweeper: every minute, only calls the app when something is waiting
select cron.schedule('ticket-notice-sweep', '* * * * *', $$
  select net.http_post(url := c.url, headers := jsonb_build_object('Authorization', 'Bearer ' || c.secret, 'Content-Type', 'application/json'), body := '{}'::jsonb, timeout_milliseconds := 55000)
  from ticket_notice_config c where c.id = 1 and exists (select 1 from ticket_notice_outbox where status = 'pending');
$$);

-- VERIFY:  select * from ticket_notice_outbox order by id desc limit 10;
--          select status, return_message from cron.job_run_details order by start_time desc limit 5;
