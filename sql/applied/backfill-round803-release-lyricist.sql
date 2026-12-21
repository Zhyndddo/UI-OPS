-- Round 803 — fill the new releases.credit_lyricist from what was already submitted (needs add-round800-release-lyricist.sql first).
-- Only EMPTY product boxes are filled; nothing is overwritten. Run STEP 1 first and look at it, then STEP 2.

-- STEP 1 — preview: which products would get which lyricist, and from where
with src as (
  select r.id, r.did, r.title,
         coalesce(nullif(btrim(f.answers->>'lyricist'), ''), nullif(btrim(d.info->>'lyricist'), '')) as lyricist,
         case when nullif(btrim(f.answers->>'lyricist'), '') is not null then 'release_info_forms' else 'rights_declarations' end as from_where
  from releases r
  left join release_info_forms f on f.release_id = r.id and f.status in ('submitted', 'confirmed')
  left join lateral (select info from rights_declarations x where x.release_id = r.id and x.status in ('confirmed', 'pending') order by x.created_at desc limit 1) d on true
  where coalesce(btrim(r.credit_lyricist), '') = ''
)
select * from src where lyricist is not null order by title;

-- STEP 2 — apply (same rule, only empty boxes). Replace the final "rollback;" with "commit;" once STEP 1 looks right.
begin;
with src as (
  select r.id,
         coalesce(nullif(btrim(f.answers->>'lyricist'), ''), nullif(btrim(d.info->>'lyricist'), '')) as lyricist
  from releases r
  left join release_info_forms f on f.release_id = r.id and f.status in ('submitted', 'confirmed')
  left join lateral (select info from rights_declarations x where x.release_id = r.id and x.status in ('confirmed', 'pending') order by x.created_at desc limit 1) d on true
  where coalesce(btrim(r.credit_lyricist), '') = ''
)
update releases r set credit_lyricist = left(src.lyricist, 200)
from src where src.id = r.id and src.lyricist is not null;
rollback;
-- UNDO (after commit): update releases set credit_lyricist = null where id in (<ids from STEP 1>);
