-- Round 882 — Secret Santa gift hunt: each gift = a picture + a wish + a secret code (QR -> /santa/<code>).
-- Pictures live in a private Storage bucket (never in the table). Tables are locked; only the API routes (service role) touch them.
create table if not exists public.santa_gifts (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,                 -- 20 random hex chars (the QR links to /santa/<code>)
  hunt text not null default '',             -- hunt name, groups gifts for the progress counter
  wish text not null check (char_length(btrim(wish)) between 1 and 600),
  photo_path text,                           -- object path in Storage bucket santa-gifts
  created_by uuid,                           -- profiles.id of the host
  found_at timestamptz,
  found_by text,
  created_at timestamptz not null default now()
);
create index if not exists idx_santa_gifts_hunt on public.santa_gifts (hunt, created_at);
alter table public.santa_gifts enable row level security;
revoke all on public.santa_gifts from anon, authenticated;
insert into storage.buckets (id, name, public) values ('santa-gifts', 'santa-gifts', false) on conflict (id) do nothing;
-- VERIFY: select count(*) from public.santa_gifts;  select id, public from storage.buckets where id = 'santa-gifts';
-- UNDO: drop table public.santa_gifts; (and empty/delete the bucket in Storage)
