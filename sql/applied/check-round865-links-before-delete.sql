-- Round 865 — READ-ONLY. Trước khi xoá khai báo trùng: đếm xem mỗi mã (4 khai báo + 3 ticket) xuất hiện ở BẢNG NÀO của app
-- (ticket, workstation, form thông tin, nhật ký...). Bản nào có nhiều chỗ tham chiếu hơn thì GIỮ; bản kia mới được xoá.
-- Bỏ qua các bảng rất lớn không liên quan (full_catalog*, lbm_*). Nếu bị timeout: chạy lại với ít mã hơn trong danh sách ids.
select * from (
  with ids(id, nhan) as (values
    ('c36e1876-cf94-4171-aa85-b8871bbaa3aa', 'OhMyGhost - khai bao CU (c36e)'),
    ('89439000-f56f-4741-ae18-1bc736f3adf3', 'OhMyGhost - khai bao MOI (8943)'),
    ('febf45d8-4128-4a6e-be60-cea9f04db476', 'OhMyGhost - ticket febf'),
    ('b3084c3d-7069-40ab-994e-b8a863630780', 'SimPo - khai bao b308'),
    ('09a5279f-6d65-4f57-befd-fd2a0f48982c', 'SimPo - khai bao UMY 09a5'),
    ('f682385c-7b44-4346-b95c-65f71512ad30', 'SimPo - ticket f682'),
    ('1db5d6c3-55e8-4c31-81ae-df4da181b7bc', 'SimPo - ticket 1db5')
  ),
  t as (
    select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and c.relname not like 'full_catalog%' and c.relname not like 'lbm\_%'
  )
  select ids.nhan, t.relname as bang,
    (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from public.%I x where to_jsonb(x)::text like %L', t.relname, '%' || ids.id || '%'), false, true, '')))[1]::text::int as so_dong
  from ids cross join t
) s
where so_dong > 0
order by nhan, bang;
