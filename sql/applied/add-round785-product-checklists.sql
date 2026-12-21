-- Round 785 — per-product task checklist posted in Telegram (edited in place as tasks tick off).
create table if not exists public.product_checklists (
  release_id uuid primary key references public.releases(id) on delete cascade,
  chat_id text not null,
  thread_id integer,
  message_id bigint,
  manual jsonb not null default '{}'::jsonb,      -- { taskKey: { s: 'done'|'skip', by: 'name', at: iso } }
  last_hash text,
  closed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.product_checklists enable row level security;   -- no policies: only the server (service role) reads / writes
create table if not exists public.product_checklist_meta (key text primary key, value text);
alter table public.product_checklist_meta enable row level security;
