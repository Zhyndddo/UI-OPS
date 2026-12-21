-- Round 803c — credits for 10 releases that have no UPC in the app but whose LBM product was found on LBM
-- (checked with LBM search: same title, artist and release date; the UPC column is only for your reference).
-- Fill only EMPTY boxes, log every change (run_id r803c-lbm). Needs credits_backfill_log from the first Round 803 file.
-- Run each STEP separately.

-- STEP 1 — PREVIEW (changes nothing): expected 10 rows
with v(did, composer, lyricist, producer, mixer, lbm_upc) as (values
 ('S(M#-15092026-0077', 'Doãn Nhật Anh, Doãn Nhật Đức, Doãn Nhật Hiếu, Nguyễn Tiến Đạt', 'Doãn Nhật Anh, Doãn Nhật Đức, Doãn Nhật Hiếu, Nguyễn Tiến Đạt', 'Đại Mèo', 'Đại Mèo', '016627823274'),
 ('YĐNL-26082026-0019', 'Ngô Lan Hương', 'Ngô Lan Hương', 'Hades', 'Hades', '016627822178'),
 ('LCH#-29072026-0414', 'Han Nguyen', 'Han Nguyen', 'WM', 'WM', '016627820556'),
 ('MHH#-05062026-0276', 'Hoàng Hạ Vi', 'Hoàng Hạ Vi', 'TeeD', 'TeeD', '016627814791'),
 ('AETN-30072026-0418', 'NS Tiến Nguyễn', 'NS Tiến Nguyễn', 'Nguyễn Đức Trọng', 'SOH Studio', '016627819987'),
 ('AVĐL-05022026-0081', 'Trịnh Công Sơn, Phạm Duy, Lữ Liên, Marc Lavoine, Édith Piaf, Louis Guglielmi, Rick Allison, Lara Fabian, Frank Thomas, Jean-Michel Rivat, Eric Charden, Salvatore Adamo, Julio Iglesias, Jean Jacques Lafont, Daniel Bevilacqua', 'Trịnh Công Sơn, Đồng Liễu, Phạm Duy, Lữ Liên, Marc Lavoine, Édith Piaf, Louis Guglielmi, Rick Allison, Lara Fabian, Frank Thomas, Jean-Michel Rivat, Eric Charden, Đồng Lan, Salvatore Adamo, Julio Iglesias, Jean Jacques Lafont, Daniel Bevilacqua', 'Viết Tân', 'Viết Tân', '016627803719'),
 ('AVNH2206-0006', 'Quan Họ Bắc Ninh, Ngô Hồng Quang', 'Quan Họ Bắc Ninh, Ngô Hồng Quang', 'Ngô Hồng Quang', 'Nguyen The Linh', '016627781086'),
 ('ACNV1106-0020', 'Nguyen Van Chung', 'Nguyen Van Chung', 'Quang Trưởng, Hoài Phi, Cường CSS, Vũ Đặng Quốc Việt, TRẦN VIỆT DƯƠNG', 'Studio 13, Macoustic, Ngô Thành Dương', '016627779861'),
 ('E"PT1006-0029', 'Đặng Hữu Phúc, Vũ Quang Trung, Lương Hải', 'Đặng Hữu Phúc, Vũ Quang Trung, Nguyễn Lam Điền', 'Vũ Huyền Trung', 'Nguyễn Quang Ba', '016627780256'),
 ('ATHQ3105-0045', 'Chung Thanh Duy, Zi Chen, Rey Vin, Lê Hữu Nhân, Nguyễn Văn Nghĩa, Trí Kiện, Thuận Võ, Nguyễn Huy Hoàng Hiệp, Huỳnh Văn', 'Chung Thanh Duy, Zi Chen, Rey Vin, Lê Hữu Nhân, Nguyễn Văn Nghĩa, Trí Kiện, Thuận Võ, Nguyễn Huy Hoàng Hiệp, Huỳnh Văn', 'Hồ Quang Hiếu, Nam Anh Studio, Reyvin, Lê Hữu Nhân, Lê Nhâm, Hoàng Phúc Anh, DJ ZAN, Hoa Xuân Đức, Drum7, Huỳnh Văn', 'Hồ Quang Hiếu, Nam Anh Studio, Reyvin, Lê Hữu Nhân, Hoàng Phúc Anh, Nam Anh, Drum7, 2T Studio', '016627779793')
)
select r.did, r.title, r.upc as upc_in_app, v.lbm_upc as upc_on_lbm, r.publishing_composer, r.credit_lyricist, r.credit_producer, r.credit_mixer
from releases r join v on v.did = r.did
order by r.did;

-- STEP 2 — APPLY (ends with rollback; change it to commit; after the counts look right)
begin;

insert into credits_backfill_log (run_id, release_id, did, field, old_value, new_value)
select 'r803c-lbm', r.id, r.did, f.field, null, f.val
from releases r
join (values
 ('S(M#-15092026-0077', 'Doãn Nhật Anh, Doãn Nhật Đức, Doãn Nhật Hiếu, Nguyễn Tiến Đạt', 'Doãn Nhật Anh, Doãn Nhật Đức, Doãn Nhật Hiếu, Nguyễn Tiến Đạt', 'Đại Mèo', 'Đại Mèo', '016627823274'),
 ('YĐNL-26082026-0019', 'Ngô Lan Hương', 'Ngô Lan Hương', 'Hades', 'Hades', '016627822178'),
 ('LCH#-29072026-0414', 'Han Nguyen', 'Han Nguyen', 'WM', 'WM', '016627820556'),
 ('MHH#-05062026-0276', 'Hoàng Hạ Vi', 'Hoàng Hạ Vi', 'TeeD', 'TeeD', '016627814791'),
 ('AETN-30072026-0418', 'NS Tiến Nguyễn', 'NS Tiến Nguyễn', 'Nguyễn Đức Trọng', 'SOH Studio', '016627819987'),
 ('AVĐL-05022026-0081', 'Trịnh Công Sơn, Phạm Duy, Lữ Liên, Marc Lavoine, Édith Piaf, Louis Guglielmi, Rick Allison, Lara Fabian, Frank Thomas, Jean-Michel Rivat, Eric Charden, Salvatore Adamo, Julio Iglesias, Jean Jacques Lafont, Daniel Bevilacqua', 'Trịnh Công Sơn, Đồng Liễu, Phạm Duy, Lữ Liên, Marc Lavoine, Édith Piaf, Louis Guglielmi, Rick Allison, Lara Fabian, Frank Thomas, Jean-Michel Rivat, Eric Charden, Đồng Lan, Salvatore Adamo, Julio Iglesias, Jean Jacques Lafont, Daniel Bevilacqua', 'Viết Tân', 'Viết Tân', '016627803719'),
 ('AVNH2206-0006', 'Quan Họ Bắc Ninh, Ngô Hồng Quang', 'Quan Họ Bắc Ninh, Ngô Hồng Quang', 'Ngô Hồng Quang', 'Nguyen The Linh', '016627781086'),
 ('ACNV1106-0020', 'Nguyen Van Chung', 'Nguyen Van Chung', 'Quang Trưởng, Hoài Phi, Cường CSS, Vũ Đặng Quốc Việt, TRẦN VIỆT DƯƠNG', 'Studio 13, Macoustic, Ngô Thành Dương', '016627779861'),
 ('E"PT1006-0029', 'Đặng Hữu Phúc, Vũ Quang Trung, Lương Hải', 'Đặng Hữu Phúc, Vũ Quang Trung, Nguyễn Lam Điền', 'Vũ Huyền Trung', 'Nguyễn Quang Ba', '016627780256'),
 ('ATHQ3105-0045', 'Chung Thanh Duy, Zi Chen, Rey Vin, Lê Hữu Nhân, Nguyễn Văn Nghĩa, Trí Kiện, Thuận Võ, Nguyễn Huy Hoàng Hiệp, Huỳnh Văn', 'Chung Thanh Duy, Zi Chen, Rey Vin, Lê Hữu Nhân, Nguyễn Văn Nghĩa, Trí Kiện, Thuận Võ, Nguyễn Huy Hoàng Hiệp, Huỳnh Văn', 'Hồ Quang Hiếu, Nam Anh Studio, Reyvin, Lê Hữu Nhân, Lê Nhâm, Hoàng Phúc Anh, DJ ZAN, Hoa Xuân Đức, Drum7, Huỳnh Văn', 'Hồ Quang Hiếu, Nam Anh Studio, Reyvin, Lê Hữu Nhân, Hoàng Phúc Anh, Nam Anh, Drum7, 2T Studio', '016627779793')
) as v(did, composer, lyricist, producer, mixer, lbm_upc) on v.did = r.did
cross join lateral (values
  ('publishing_composer', r.publishing_composer, v.composer),
  ('credit_lyricist',     r.credit_lyricist,     v.lyricist),
  ('credit_producer',     r.credit_producer,     v.producer),
  ('credit_mixer',        r.credit_mixer,        v.mixer)
) as f(field, cur, val)
where coalesce(btrim(f.cur), '') = '' and coalesce(btrim(f.val), '') <> '';

update releases r set publishing_composer = l.new_value from credits_backfill_log l
  where l.run_id = 'r803c-lbm' and l.field = 'publishing_composer' and l.release_id = r.id and coalesce(btrim(r.publishing_composer),'') = '';
update releases r set credit_lyricist = l.new_value from credits_backfill_log l
  where l.run_id = 'r803c-lbm' and l.field = 'credit_lyricist' and l.release_id = r.id and coalesce(btrim(r.credit_lyricist),'') = '';
update releases r set credit_producer = l.new_value from credits_backfill_log l
  where l.run_id = 'r803c-lbm' and l.field = 'credit_producer' and l.release_id = r.id and coalesce(btrim(r.credit_producer),'') = '';
update releases r set credit_mixer = l.new_value from credits_backfill_log l
  where l.run_id = 'r803c-lbm' and l.field = 'credit_mixer' and l.release_id = r.id and coalesce(btrim(r.credit_mixer),'') = '';

select field, count(*) as boxes_filled from credits_backfill_log where run_id = 'r803c-lbm' group by field order by field;

rollback;   -- <- change to: commit;

-- UNDO (after a commit): same pattern as before with run_id 'r803c-lbm'
-- begin;
-- update releases r set publishing_composer = null from credits_backfill_log l where l.run_id='r803c-lbm' and l.field='publishing_composer' and l.release_id=r.id and r.publishing_composer = l.new_value;
-- update releases r set credit_lyricist     = null from credits_backfill_log l where l.run_id='r803c-lbm' and l.field='credit_lyricist'     and l.release_id=r.id and r.credit_lyricist     = l.new_value;
-- update releases r set credit_producer     = null from credits_backfill_log l where l.run_id='r803c-lbm' and l.field='credit_producer'     and l.release_id=r.id and r.credit_producer     = l.new_value;
-- update releases r set credit_mixer        = null from credits_backfill_log l where l.run_id='r803c-lbm' and l.field='credit_mixer'        and l.release_id=r.id and r.credit_mixer        = l.new_value;
-- delete from credits_backfill_log where run_id='r803c-lbm';
-- commit;
