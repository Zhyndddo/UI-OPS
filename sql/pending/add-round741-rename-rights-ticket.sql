-- Round 741 — the ticket type "Khai báo bản quyền" is now called "Xác nhận bản quyền và Thông tin phát hành". Safe to re-run.
update public.ticket_tabs set label = 'Xác nhận bản quyền và Thông tin phát hành' where key = 'rights_declaration';
-- UNDO: update public.ticket_tabs set label = 'Khai báo bản quyền' where key = 'rights_declaration';
