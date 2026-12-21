-- Round 833 — tiny diagnostic log of what happens to the LabelMaster login (refresh ok/fail, 401s, ping). Short rows, no tokens stored.
create table if not exists lbm_token_log (
  id bigserial primary key,
  at timestamptz not null default now(),
  profile_id uuid,
  event text not null,
  detail text
);
create index if not exists lbm_token_log_at_idx on lbm_token_log (at desc);
alter table lbm_token_log enable row level security;
-- READ IT (newest first):  select at, event, detail from lbm_token_log order by id desc limit 40;
-- clean up later:          delete from lbm_token_log where at < now() - interval '14 days';
