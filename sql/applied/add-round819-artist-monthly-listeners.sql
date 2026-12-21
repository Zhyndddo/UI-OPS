-- Round 819 — Spotify monthly listeners on the Artist List (read once on 14/12/2026 from the public artist pages).
-- STEP 1 — add the two columns (safe to re-run).
alter table artists add column if not exists spotify_monthly_listeners bigint;
alter table artists add column if not exists spotify_monthly_listeners_at date;

-- STEP 2 — PREVIEW which of the 20 names already exist in Artist List (nothing is written). Check every row has exactly 1 match.
with v(name, listeners) as (values
  ('Tiên Tiên',884626),('ICM',652415),('Thịnh Suy',661134),('Ngô Lan Hương',566798),('TRANG',303122),
  ('Tùng',214184),('Trọng Nhân',95121),('meChill',61762),('Ducth Music',184584),('Touliver',626870),
  ('Nguyen Van Chung',277721),('Justatee',2212859),('Kiều Chi',289989),('Qinn Media',225281),('Khả Hiệp',234845),
  ('Jena',98428),('Lillie',111548),('NamDuc',170105),('Nguyễn Thương',171103),('Nam Con',88810))
select v.name, v.listeners, count(a.id) as khop, string_agg(a.stage_name, ' | ') as ten_trong_app
from v left join artists a on lower(btrim(a.stage_name)) = lower(btrim(v.name))
group by v.name, v.listeners order by khop, v.name;

-- STEP 3 — APPLY (only names with exactly one match; Jack-J97 is left out on purpose). Replace rollback with commit when happy.
begin;
with v(name, listeners) as (values
  ('Tiên Tiên',884626),('ICM',652415),('Thịnh Suy',661134),('Ngô Lan Hương',566798),('TRANG',303122),
  ('Tùng',214184),('Trọng Nhân',95121),('meChill',61762),('Ducth Music',184584),('Touliver',626870),
  ('Nguyen Van Chung',277721),('Justatee',2212859),('Kiều Chi',289989),('Qinn Media',225281),('Khả Hiệp',234845),
  ('Jena',98428),('Lillie',111548),('NamDuc',170105),('Nguyễn Thương',171103),('Nam Con',88810)),
m as (select v.listeners, min(a.id::text)::uuid as id from v join artists a on lower(btrim(a.stage_name)) = lower(btrim(v.name)) group by v.name, v.listeners having count(*) = 1)
update artists a set spotify_monthly_listeners = m.listeners, spotify_monthly_listeners_at = date '2026-12-14' from m where a.id = m.id;
select count(*) as da_cap_nhat from artists where spotify_monthly_listeners_at = date '2026-12-14';
rollback;

-- STEP 4 — RE-RANK: VIEENT's own artists (from the app's releases) by 2026 Spotify streams entered in Stream workstation. Jack-J97 excluded.
with rel as (
  select r.id as release_id, unnest(case when cardinality(r.main_artist_tags) > 0 then r.main_artist_tags else string_to_array(r.main_artist, ',') end) as nm
  from releases r where r.release_date between date '2026-01-01' and date '2026-12-31')
select btrim(rel.nm) as nghe_si, a.spotify_monthly_listeners as monthly_listeners, count(distinct rel.release_id) as so_du_an,
       coalesce(sum(case when m.current_spotify ~ '^[0-9,]+$' then replace(m.current_spotify, ',', '')::bigint end), 0) as spotify_streams_da_nhap   -- only plain numbers; '1.2M' style cells are skipped
from rel
left join artists a on lower(btrim(a.stage_name)) = lower(btrim(rel.nm))
left join release_stream_metrics m on m.release_id = rel.release_id
where lower(btrim(rel.nm)) not in ('jack', 'jack - j97', 'jack j97', 'jack-j97')
group by btrim(rel.nm), a.spotify_monthly_listeners
order by spotify_streams_da_nhap desc, so_du_an desc limit 20;

-- ============================================================================
-- STEP 5 — LabelMaster stream totals per artist for 2026 (read 14/12/2026 from LBM's top-artists report, 01/01–13/12/2026; the 100 biggest artist groups).
-- Each total adds every group the artist is named in, so a collab counts for everyone credited on it and the numbers overlap. Groups outside the top 100 are missing.
-- Safe to re-run.
create table if not exists artist_lbm_streams (
  artist_id uuid not null references artists(id) on delete cascade,
  year int not null,
  streams bigint not null,
  note text,
  fetched_at date not null default current_date,
  primary key (artist_id, year)
);
alter table artist_lbm_streams enable row level security;

begin;
with v(name, streams) as (values
  ('Tiên Tiên',23765718),('ICM',20033606),('Thịnh Suy',16014086),('Ngô Lan Hương',12440990),('Trang',10126042),
  ('Tùng',8777101),('Trọng Nhân',6807308),('meChill',6383661),('Nguyen Van Chung',2564103),('Qinn Media',2261786),
  ('Khả Hiệp',2173875),('Jena',2136221),('NamDuc',1995655),('Nguyễn Thương',1999718),('Nam Con',571248)),
m as (select v.streams, min(a.id::text)::uuid as id from v join artists a on lower(btrim(a.stage_name)) = lower(btrim(v.name)) group by v.name, v.streams having count(*) = 1)
insert into artist_lbm_streams (artist_id, year, streams, note, fetched_at)
select id, 2026, streams, 'LBM top-artists report 01/01-13/12/2026, sum of groups naming the artist', date '2026-12-14' from m
on conflict (artist_id, year) do update set streams = excluded.streams, note = excluded.note, fetched_at = excluded.fetched_at;
select count(*) as da_ghi from artist_lbm_streams where year = 2026;   -- expect 15
rollback;   -- change to commit when da_ghi = 15
