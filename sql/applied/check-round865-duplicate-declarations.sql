-- Round 865 — READ-ONLY sweep: khai báo bản quyền (/newproject) trùng nhau từ thời chưa có luật chặn trùng.
-- Trùng = cùng title_key + artist_key (đúng luật chặn hiện tại), còn hiệu lực (pending / confirmed), bỏ form demo.

-- A) Các nhóm trùng, mỗi dòng là một bản khai báo (bản đầu tiên của nhóm là "gốc", các bản sau là "trùng")
with live as (
  select d.*, row_number() over (partition by title_key, artist_key order by created_at) as rn,
         count(*)    over (partition by title_key, artist_key) as n
  from public.rights_declarations d
  where status in ('pending','confirmed')
    and coalesce(verify_audit->>'_demo','') <> 'true'
    and coalesce(length(title_key),0) >= 2
)
select title_key, artist_key, n as so_ban, rn as thu_tu,
       case when rn = 1 then 'gốc (cũ nhất)' else 'TRÙNG' end as vai_tro,
       id, song_title, performer, status, created_at, confirmed_at, ticket_id, release_id, signer_name
from live
where n > 1
order by title_key, artist_key, rn;

-- B) Tóm tắt
select count(*) as so_nhom_trung, coalesce(sum(n - 1), 0) as so_ban_thua
from (
  select count(*) as n
  from public.rights_declarations
  where status in ('pending','confirmed')
    and coalesce(verify_audit->>'_demo','') <> 'true'
    and coalesce(length(title_key),0) >= 2
  group by title_key, artist_key
  having count(*) > 1
) g;

-- C) Cùng tên bài nhưng khác nghệ sĩ (có thể là cùng bài gõ khác tên nghệ sĩ) — chỉ để xem, luật hiện tại KHÔNG coi là trùng
select title_key, count(distinct artist_key) as so_nghe_si, string_agg(distinct performer, ' | ') as performers, count(*) as so_ban
from public.rights_declarations
where status in ('pending','confirmed')
  and coalesce(verify_audit->>'_demo','') <> 'true'
  and coalesce(length(title_key),0) >= 2
group by title_key
having count(distinct artist_key) > 1
order by so_ban desc
limit 50;
