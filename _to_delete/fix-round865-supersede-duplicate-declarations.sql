-- Round 865 — chuyển các bản khai báo TRÙNG sang "superseded" (đúng cách app vẫn làm khi một khai báo mới thay bản cũ).
-- KHÔNG xoá dòng nào; replaced_by trỏ tới bản được giữ. Luật chặn trùng chỉ đếm pending/confirmed nên các bản này tự thoát khỏi diện "trùng".
-- Ticket KHÔNG bị đụng tới.
-- UNDO: update public.rights_declarations set status='confirmed', replaced_by=null where id in ('c36e1876-cf94-4171-aa85-b8871bbaa3aa','b3084c3d-7069-40ab-994e-b8a863630780');

-- 1) Oh My Ghost (Hà Linh): giữ 89439000 (ticket febf45d8 đang trỏ vào đó), bỏ bản c36e1876
update public.rights_declarations
set status = 'superseded', replaced_by = '89439000-f56f-4741-ae18-1bc736f3adf3'
where id = 'c36e1876-cf94-4171-aa85-b8871bbaa3aa' and status = 'confirmed' and replaced_by is null;

-- 2) SimPồ: cả hai bản đều đã Confirm + có ticket COMPLETE riêng -> giữ bản có UMY (09a5279f), bỏ bản b3084c3d
update public.rights_declarations
set status = 'superseded', replaced_by = '09a5279f-6d65-4f57-befd-fd2a0f48982c'
where id = 'b3084c3d-7069-40ab-994e-b8a863630780' and status = 'confirmed' and replaced_by is null;

-- Kiểm tra lại: phải ra 2 dòng superseded, và câu A của check-round865 không còn nhóm trùng nào
select id, song_title, performer, status, replaced_by from public.rights_declarations
where id in ('c36e1876-cf94-4171-aa85-b8871bbaa3aa','b3084c3d-7069-40ab-994e-b8a863630780');
