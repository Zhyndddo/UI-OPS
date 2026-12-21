-- Round 803b — credits for the few releases that have no UPC in the app but ARE in the LBM report
-- (matched by title + artist + release date, checked by hand). Fill only EMPTY boxes, log every change.
-- Needs credits_backfill_log from the first Round 803 file. Run each STEP separately.

-- STEP 1 — PREVIEW (changes nothing): the 9 releases and which boxes are still empty
with v(did, composer, lyricist, producer, mixer) as (values
 ('NCTM-19112026-0273', 'Trọng Nhân', 'Trọng Nhân', 'Trọng Nhân', 'Trọng Nhân'),
 ('ព#NT-23102026-0193', 'Nen Tum', 'Nen Tum', 'Nen Kdep', 'Nen Kdep'),
 ('TCKĐ-14092026-0072', 'Nguyễn Gia Bảo, Đức Kaishi', 'Nguyễn Gia Bảo, Đức Kaishi', 'JustinTechN9', 'Hưng Caocao'),
 ('TRTT-14082026-0510', 'Trường Lê', 'Trường Lê', 'Phong Lê', 'Lê Trường Khang'),
 ('TRTT-14082026-0511', 'Trường Lê', 'Trường Lê', 'Phong Lê', 'Lê Trường Khang'),
 ('NMBT-08082026-0432', 'Bùi Thế Bảo', 'Bùi Thế Bảo', 'P.H.A', 'Nam Anh'),
 ('NNTN-25072026-0408', 'NS Tiến Nguyễn', 'NS Tiến Nguyễn', 'Nguyễn Đức Trọng', 'SOH Studio'),
 ('NNTN-21072026-0397', 'NS Tiến Nguyễn', 'NS Tiến Nguyễn', 'Nguyễn Đức Trọng', 'SOH Studio'),
 ('CLY#-23062026-0337', 'Nguyên Trung', 'Nguyên Trung', 'Nguyên Trung', 'Nguyên Trung')
)
select r.did, r.title, r.publishing_composer, r.credit_lyricist, r.credit_producer, r.credit_mixer
from releases r join v on v.did = r.did
order by r.did;
-- expected: 9 rows. If fewer, a DID is spelled differently — tell me which one is missing.

-- STEP 2 — APPLY (ends with rollback; change it to commit; after the counts look right)
begin;

insert into credits_backfill_log (run_id, release_id, did, field, old_value, new_value)
select 'r803b-title', r.id, r.did, f.field, null, f.val
from releases r
join (values
 ('NCTM-19112026-0273', 'Trọng Nhân', 'Trọng Nhân', 'Trọng Nhân', 'Trọng Nhân'),
 ('ព#NT-23102026-0193', 'Nen Tum', 'Nen Tum', 'Nen Kdep', 'Nen Kdep'),
 ('TCKĐ-14092026-0072', 'Nguyễn Gia Bảo, Đức Kaishi', 'Nguyễn Gia Bảo, Đức Kaishi', 'JustinTechN9', 'Hưng Caocao'),
 ('TRTT-14082026-0510', 'Trường Lê', 'Trường Lê', 'Phong Lê', 'Lê Trường Khang'),
 ('TRTT-14082026-0511', 'Trường Lê', 'Trường Lê', 'Phong Lê', 'Lê Trường Khang'),
 ('NMBT-08082026-0432', 'Bùi Thế Bảo', 'Bùi Thế Bảo', 'P.H.A', 'Nam Anh'),
 ('NNTN-25072026-0408', 'NS Tiến Nguyễn', 'NS Tiến Nguyễn', 'Nguyễn Đức Trọng', 'SOH Studio'),
 ('NNTN-21072026-0397', 'NS Tiến Nguyễn', 'NS Tiến Nguyễn', 'Nguyễn Đức Trọng', 'SOH Studio'),
 ('CLY#-23062026-0337', 'Nguyên Trung', 'Nguyên Trung', 'Nguyên Trung', 'Nguyên Trung')
) as v(did, composer, lyricist, producer, mixer) on v.did = r.did
cross join lateral (values
  ('publishing_composer', r.publishing_composer, v.composer),
  ('credit_lyricist',     r.credit_lyricist,     v.lyricist),
  ('credit_producer',     r.credit_producer,     v.producer),
  ('credit_mixer',        r.credit_mixer,        v.mixer)
) as f(field, cur, val)
where coalesce(btrim(f.cur), '') = '' and coalesce(btrim(f.val), '') <> '';

update releases r set publishing_composer = l.new_value from credits_backfill_log l
  where l.run_id = 'r803b-title' and l.field = 'publishing_composer' and l.release_id = r.id and coalesce(btrim(r.publishing_composer),'') = '';
update releases r set credit_lyricist = l.new_value from credits_backfill_log l
  where l.run_id = 'r803b-title' and l.field = 'credit_lyricist' and l.release_id = r.id and coalesce(btrim(r.credit_lyricist),'') = '';
update releases r set credit_producer = l.new_value from credits_backfill_log l
  where l.run_id = 'r803b-title' and l.field = 'credit_producer' and l.release_id = r.id and coalesce(btrim(r.credit_producer),'') = '';
update releases r set credit_mixer = l.new_value from credits_backfill_log l
  where l.run_id = 'r803b-title' and l.field = 'credit_mixer' and l.release_id = r.id and coalesce(btrim(r.credit_mixer),'') = '';

select field, count(*) as boxes_filled from credits_backfill_log where run_id = 'r803b-title' group by field order by field;

rollback;   -- <- change to: commit;

-- UNDO (after a commit), same pattern as the first file, with run_id 'r803b-title':
-- begin;
-- update releases r set publishing_composer = null from credits_backfill_log l where l.run_id='r803b-title' and l.field='publishing_composer' and l.release_id=r.id and r.publishing_composer = l.new_value;
-- update releases r set credit_lyricist     = null from credits_backfill_log l where l.run_id='r803b-title' and l.field='credit_lyricist'     and l.release_id=r.id and r.credit_lyricist     = l.new_value;
-- update releases r set credit_producer     = null from credits_backfill_log l where l.run_id='r803b-title' and l.field='credit_producer'     and l.release_id=r.id and r.credit_producer     = l.new_value;
-- update releases r set credit_mixer        = null from credits_backfill_log l where l.run_id='r803b-title' and l.field='credit_mixer'        and l.release_id=r.id and r.credit_mixer        = l.new_value;
-- delete from credits_backfill_log where run_id='r803b-title';
-- commit;
