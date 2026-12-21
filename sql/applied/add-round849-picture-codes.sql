-- Round 849 — /picture access codes: each code opens ONE picture template (and so saves to that template's Drive folder).
-- Codes are created / switched off in Tools -> Picture render (admin + dev). Only the server (service role) reads this table.
create table if not exists public.picture_codes (
  code        text primary key,
  template_id text not null,                 -- "collab" | "invitation" (ids in lib/pictureRenderConfig.js)
  label       text,                          -- free note, e.g. who got this code
  active      boolean not null default true,
  created_by  text,
  created_at  timestamptz not null default now()
);
alter table public.picture_codes enable row level security;   -- no policies on purpose: browsers cannot read the codes
