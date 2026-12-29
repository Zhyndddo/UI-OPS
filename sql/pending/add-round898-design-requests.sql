-- Round 898 — /design-request: every request sent from the app (and written to the Google Sheet "2026 REQUEST DESIGN & VIDEO - VIEENT") is also logged here
-- in the sheet's OLD layout (Priority, TASK, Platform, Size, Description, Start, Deadline, code, status REQUEST/RECEIVE/PROCESS/COMPLETE/REFUND/ARCHIVED),
-- so nothing is lost if the team later moves to the app's own tickets. The status is read back from the sheet (BACKLOG) by the "Cập nhật" button.
-- Locked table: only the API route (service role) reads / writes it.
create table if not exists public.design_requests (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid unique,                          -- the app ticket (tickets.id) this row was copied from
  code text not null unique,                      -- the sheet's own key: ddMMyyyyHHmmss + e-mail + Type Request + Design Type
  team text not null check (team in ('Artist','Social','Other')),
  tab text not null default '',                   -- ARTIST / SOCIAL / OTHER (the sheet tab the row was written to)
  sheet_row int,
  requested_at timestamptz not null default now(),
  type_request text not null default '',          -- Create new / Resize
  priority text not null default 'Normal',        -- Normal / Urgent
  platform text not null default '',
  design_type text not null default '',
  ratio text not null default '',                 -- the sheet's "Size" column
  project text not null default '',
  artist text not null default '',
  description text not null default '',
  task text not null default '',                  -- "<Type request> - <Design type>\n<Project> - <Artist>"
  start_date date,
  deadline date,
  user_name text not null default '',             -- name from the sheet's user list
  user_email text not null default '',
  created_by uuid,                                -- profiles.id of the signed-in sender
  created_by_name text not null default '',
  status text not null default 'REQUEST',
  executor text not null default '',
  received_at text not null default '',
  processing_at text not null default '',
  completed_at text not null default '',
  refunded_at text not null default '',
  archived_at text not null default '',
  synced_at timestamptz
);
create index if not exists design_requests_created_idx on public.design_requests (requested_at desc);
create index if not exists design_requests_by_idx on public.design_requests (created_by, requested_at desc);
alter table public.design_requests add column if not exists ticket_id uuid unique;   -- (for a table created before ticket_id existed)
alter table public.design_requests enable row level security;
revoke all on public.design_requests from anon, authenticated;
-- VERIFY: select code, team, status, requested_at from public.design_requests order by requested_at desc limit 20;
-- UNDO: drop table public.design_requests;

-- Round 899 — why a ticket made in /tickets/design/new was NOT copied to the sheet (shown in /design-request, with a retry button)
create table if not exists public.design_request_skips (
  ticket_id uuid primary key,
  reason text not null default '',
  summary text not null default '',                 -- "<project> - <artist>" for the list
  created_by uuid,
  created_by_name text not null default '',
  created_at timestamptz not null default now()
);
alter table public.design_request_skips enable row level security;
revoke all on public.design_request_skips from anon, authenticated;
-- UNDO: drop table public.design_request_skips;
