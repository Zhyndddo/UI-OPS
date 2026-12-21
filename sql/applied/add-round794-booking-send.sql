-- Round 794 — "Booking gửi Marketing": AR confirms the booking text on the product page, the app posts it to the Marketing group.
-- One row per send (a product can be sent in several parts: only some hạng mục each time). Server only (service role): RLS on, no policies.
-- UNDO: drop table public.booking_sends;
create table if not exists public.booking_sends (
  id bigint generated always as identity primary key,
  release_id uuid not null,
  package_name text,
  line_ids uuid[] not null default '{}',
  items jsonb not null default '[]',        -- [{ id, label }] ticked package lines
  extra_items text,                          -- free text "other hạng mục"
  link_sound text,
  audio_cut text,
  text_sent text,                            -- the exact message that was posted
  sent_by uuid,
  sent_by_name text,
  tg_status text not null default 'sent',    -- sent | failed
  tg_error text,
  created_at timestamptz not null default now()
);
create index if not exists booking_sends_release on public.booking_sends (release_id, created_at desc);
alter table public.booking_sends enable row level security;
