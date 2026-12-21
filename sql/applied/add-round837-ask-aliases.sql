-- Round 837 — Friday learns new ways of asking. A row maps a phrase people type ("bao gio ra") to wording Friday already understands ("tinh trang").
-- status: suggested (daily review by Claude / the LLM helper proposes) -> approved (a person confirmed; Friday uses it) or rejected.
-- Only the server (service role) reads and writes this table. Safe to re-run.
create table if not exists public.tg_ask_aliases (
  id bigserial primary key,
  phrase text not null,                       -- normalized (no accents, lowercase), 3-80 chars
  replacement text not null,                  -- normalized wording the rules understand, 2-120 chars
  status text not null default 'suggested' check (status in ('suggested','approved','rejected')),
  source text not null default 'manual',      -- manual | claude | llm
  example text,                               -- one real question that led to it
  reason text,                                -- why (short)
  note text,                                  -- the human's instruction / comment
  decided_by text,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists tg_ask_aliases_phrase_idx on public.tg_ask_aliases (phrase) where status <> 'rejected';
alter table public.tg_ask_aliases enable row level security;
-- UNDO: drop table public.tg_ask_aliases;
