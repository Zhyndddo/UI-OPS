-- Round 803 — fill empty Composer / Lyricist / Producer / Mixer on `releases` from the LBM TRACK report.
-- Rules: match by UPC only (exact, leading zeros ignored); fill ONLY boxes that are empty; never overwrite.
-- Every change is written to credits_backfill_log so the whole batch can be undone.
--
-- STEP 0 (once): in Supabase > Table Editor > "New table" > "Import data from CSV", import lbm_credits_import.csv
--   as a table named  lbm_credits_import  and set EVERY column type to TEXT (so UPC keeps its leading zero).
--
-- Run each STEP separately (the editor shows only the result of the last statement of a run).

-- STEP 1 — one-time: the undo log table
create table if not exists credits_backfill_log (
  id bigserial primary key,
  run_id text not null,
  release_id uuid not null,
  did text,
  field text not null,
  old_value text,
  new_value text,
  created_at timestamptz not null default now()
);

-- STEP 2 — PREVIEW, changes nothing: how many releases match and how many boxes would be filled
select
  count(*)                                                                         as releases_matched,
  count(*) filter (where coalesce(btrim(r.publishing_composer),'') = '' and coalesce(btrim(c.composer),'') <> '') as fill_composer,
  count(*) filter (where coalesce(btrim(r.credit_lyricist),'')    = '' and coalesce(btrim(c.lyricist),'')  <> '') as fill_lyricist,
  count(*) filter (where coalesce(btrim(r.credit_producer),'')    = '' and coalesce(btrim(c.producer),'')  <> '') as fill_producer,
  count(*) filter (where coalesce(btrim(r.credit_mixer),'')       = '' and coalesce(btrim(c.mixer),'')     <> '') as fill_mixer
from releases r
join lbm_credits_import c
  on c.upc <> '' and ltrim(regexp_replace(coalesce(r.upc,''), '\D', '', 'g'), '0') = ltrim(c.upc, '0');

-- STEP 2b — PREVIEW rows (look at some): what would go where
select r.did, r.title, c.title as lbm_title, c.composer, c.lyricist, c.producer, c.mixer
from releases r
join lbm_credits_import c
  on c.upc <> '' and ltrim(regexp_replace(coalesce(r.upc,''), '\D', '', 'g'), '0') = ltrim(c.upc, '0')
where coalesce(btrim(r.publishing_composer),'') = '' or coalesce(btrim(r.credit_lyricist),'') = ''
   or coalesce(btrim(r.credit_producer),'') = '' or coalesce(btrim(r.credit_mixer),'') = ''
order by r.release_date desc nulls last
limit 60;

-- STEP 3 — APPLY. It ends with "rollback;" so the first run changes nothing and shows the counts.
-- When the counts look right, change the last word "rollback;" to "commit;" and run it again.
begin;

insert into credits_backfill_log (run_id, release_id, did, field, old_value, new_value)
select 'r803-lbm', r.id, r.did, f.field, null, left(btrim(f.val), 300)
from releases r
join lbm_credits_import c
  on c.upc <> '' and ltrim(regexp_replace(coalesce(r.upc,''), '\D', '', 'g'), '0') = ltrim(c.upc, '0')
cross join lateral (values
  ('publishing_composer', r.publishing_composer, c.composer),
  ('credit_lyricist',     r.credit_lyricist,     c.lyricist),
  ('credit_producer',     r.credit_producer,     c.producer),
  ('credit_mixer',        r.credit_mixer,        c.mixer)
) as f(field, cur, val)
where coalesce(btrim(f.cur), '') = '' and coalesce(btrim(f.val), '') <> '';

update releases r set publishing_composer = l.new_value from credits_backfill_log l
  where l.run_id = 'r803-lbm' and l.field = 'publishing_composer' and l.release_id = r.id and coalesce(btrim(r.publishing_composer),'') = '';
update releases r set credit_lyricist = l.new_value from credits_backfill_log l
  where l.run_id = 'r803-lbm' and l.field = 'credit_lyricist' and l.release_id = r.id and coalesce(btrim(r.credit_lyricist),'') = '';
update releases r set credit_producer = l.new_value from credits_backfill_log l
  where l.run_id = 'r803-lbm' and l.field = 'credit_producer' and l.release_id = r.id and coalesce(btrim(r.credit_producer),'') = '';
update releases r set credit_mixer = l.new_value from credits_backfill_log l
  where l.run_id = 'r803-lbm' and l.field = 'credit_mixer' and l.release_id = r.id and coalesce(btrim(r.credit_mixer),'') = '';

select field, count(*) as boxes_filled from credits_backfill_log where run_id = 'r803-lbm' group by field order by field;

rollback;   -- <- change to: commit;

-- UNDO (only after a commit): put every filled box back to empty, but only where nobody has edited it since
-- begin;
-- update releases r set publishing_composer = null from credits_backfill_log l where l.run_id='r803-lbm' and l.field='publishing_composer' and l.release_id=r.id and r.publishing_composer = l.new_value;
-- update releases r set credit_lyricist     = null from credits_backfill_log l where l.run_id='r803-lbm' and l.field='credit_lyricist'     and l.release_id=r.id and r.credit_lyricist     = l.new_value;
-- update releases r set credit_producer     = null from credits_backfill_log l where l.run_id='r803-lbm' and l.field='credit_producer'     and l.release_id=r.id and r.credit_producer     = l.new_value;
-- update releases r set credit_mixer        = null from credits_backfill_log l where l.run_id='r803-lbm' and l.field='credit_mixer'        and l.release_id=r.id and r.credit_mixer        = l.new_value;
-- delete from credits_backfill_log where run_id='r803-lbm';
-- commit;
