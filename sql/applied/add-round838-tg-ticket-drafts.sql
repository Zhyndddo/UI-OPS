-- Round 838 — /ticket in the Friday group: a typed request waits here until a linked person presses ✅ (then a real ticket is made). Safe to re-run.
create table if not exists public.tg_ticket_drafts (
  id bigserial primary key,
  chat_id text not null,
  msg_id bigint,
  poster_tg_id bigint,
  poster_name text,
  kind text not null,                  -- manual_claim | report_conflict
  release_id uuid,
  query text,
  urls text[] not null default '{}',
  note text,
  status text not null default 'open', -- open | created | cancelled
  ticket_id uuid,
  created_at timestamptz not null default now()
);
create unique index if not exists tg_ticket_drafts_msg_idx on public.tg_ticket_drafts (chat_id, msg_id);
alter table public.tg_ticket_drafts enable row level security;
-- UNDO: drop table public.tg_ticket_drafts;
