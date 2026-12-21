-- Round 865 — XOÁ HẲN 2 khai báo trùng (KHÔNG hoàn tác được). Mỗi nhóm là MỘT khối do $$ riêng: có kiểm tra an toàn,
-- sai một điều kiện là tự dừng và rollback toàn khối (không xoá gì). Chạy từng khối một, đọc kết quả NOTICE.
-- Quy tắc: giữ bản đã map vào sản phẩm (releases.rights_declaration.declaration_id); thứ gì bản bị xoá có mà bản giữ thiếu thì chuyển sang bản giữ.
-- Nếu báo "column rights_declaration is of type json": đổi jsonb_set(rights_declaration, ...) thành jsonb_set(rights_declaration::jsonb, ...)::json rồi chạy lại.

-- ===== NHÓM 1: Oh My Ghost (Hà Linh) — GIỮ c36e1876 (sản phẩm đang dùng), XOÁ 89439000 =====
do $$
declare keep uuid := 'c36e1876-cf94-4171-aa85-b8871bbaa3aa'; gone uuid := '89439000-f56f-4741-ae18-1bc736f3adf3';
        tk uuid := 'febf45d8-4128-4a6e-be60-cea9f04db476'; rel uuid := '583bdb1a-0954-43e8-b223-d7d9d5f8d4f6';
        mixer_full text := 'Trianglory (Nguyễn Hữu Hoàng) - Nguyễn Phan Anh Khôi'; n int;
begin
  if (select count(*) from public.rights_declarations where id in (keep, gone) and status = 'confirmed') <> 2 then raise exception 'Khong con dung 2 ban confirmed — dung lai'; end if;
  if (select data->>'declarationId' from public.tickets where id = tk) is distinct from gone::text then raise exception 'Ticket febf khong tro vao ban se xoa — dung lai'; end if;
  if (select rights_declaration->>'declaration_id' from public.releases where id = rel) is distinct from keep::text then raise exception 'San pham khong tro vao ban se giu — dung lai'; end if;
  -- chuyển sang bản giữ: ticket trỏ về bản giữ; tên mixer đầy đủ (bản bị xoá có "Khôi", bản giữ thiếu)
  update public.tickets set data = jsonb_set(data, '{declarationId}', to_jsonb(keep::text)) where id = tk;
  update public.rights_declarations set mixer = mixer_full where id = keep;
  update public.releases set rights_declaration = jsonb_set(rights_declaration, '{mixer}', to_jsonb(mixer_full)) where id = rel;
  delete from public.rights_declaration_log where declaration_id = gone;  get diagnostics n = row_count;
  raise notice 'Nhom 1: xoa % dong nhat ky (du kien 5)', n;
  if n <> 5 then raise exception 'So dong nhat ky khac du kien (5) — rollback'; end if;
  delete from public.rights_declarations where id = gone;
  raise notice 'Nhom 1: xong. Con phai xoa tay file PDF Drive cua ban bi xoa: 1i2yWdETCOGzGDgPx_f7Pqm7YbxRjNYIZ';
end $$;

-- ===== NHÓM 2: SimPồ — GIỮ 09a5279f (UMY, sản phẩm + ticket 1db5d6c3), XOÁ b3084c3d + ticket mồ côi f682385c =====
do $$
declare keep uuid := '09a5279f-6d65-4f57-befd-fd2a0f48982c'; gone uuid := 'b3084c3d-7069-40ab-994e-b8a863630780';
        tk_gone uuid := 'f682385c-7b44-4346-b95c-65f71512ad30'; tk_keep uuid := '1db5d6c3-55e8-4c31-81ae-df4da181b7bc';
        rel uuid := '5d77315e-134b-40bf-9fe4-208fdd68c543'; n int;
begin
  if (select count(*) from public.rights_declarations where id in (keep, gone) and status = 'confirmed') <> 2 then raise exception 'Khong con dung 2 ban confirmed — dung lai'; end if;
  if (select rights_declaration->>'declaration_id' from public.releases where id = rel) is distinct from keep::text then raise exception 'San pham khong tro vao ban se giu — dung lai'; end if;
  if (select data->>'declarationId' from public.tickets where id = tk_gone) is distinct from gone::text then raise exception 'Ticket f682 khong tro vao ban se xoa — dung lai'; end if;
  if (select data->>'declarationId' from public.tickets where id = tk_keep) is distinct from keep::text then raise exception 'Ticket 1db5 khong tro vao ban se giu — dung lai'; end if;
  delete from public.notifications x where to_jsonb(x)::text like '%' || tk_gone::text || '%' and to_jsonb(x)::text not like '%' || tk_keep::text || '%';  get diagnostics n = row_count;
  raise notice 'Nhom 2: xoa % thong bao (du kien 3)', n;  if n > 3 then raise exception 'Qua nhieu thong bao — rollback'; end if;
  delete from public.ticket_notice_outbox x where to_jsonb(x)::text like '%' || tk_gone::text || '%' and to_jsonb(x)::text not like '%' || tk_keep::text || '%';  get diagnostics n = row_count;
  raise notice 'Nhom 2: xoa % dong outbox (du kien 2)', n;  if n > 2 then raise exception 'Qua nhieu outbox — rollback'; end if;
  delete from public.rights_declaration_log where declaration_id = gone or ticket_id = tk_gone;  get diagnostics n = row_count;
  raise notice 'Nhom 2: xoa % dong nhat ky (du kien tu 5 den 9)', n;  if n > 9 then raise exception 'Qua nhieu nhat ky — rollback'; end if;
  delete from public.rights_declarations where id = gone;
  delete from public.tickets where id = tk_gone and status = 'COMPLETE';
  raise notice 'Nhom 2: xong. Con phai xoa tay file PDF Drive cua ban bi xoa: 1BM05-ri5lwRQXYp9TbZoGHZ_OtB4SR8H';
end $$;

-- ===== KIỂM TRA SAU CÙNG: không còn mã nào của bản đã xoá =====
select 'con tham chieu toi 89439000' as kiem_tra, count(*) from public.tickets where data::text like '%89439000-f56f%'
union all select 'con khai bao 89439000/b3084c3d', count(*) from public.rights_declarations where id in ('89439000-f56f-4741-ae18-1bc736f3adf3','b3084c3d-7069-40ab-994e-b8a863630780')
union all select 'con ticket f682385c', count(*) from public.tickets where id = 'f682385c-7b44-4346-b95c-65f71512ad30';
