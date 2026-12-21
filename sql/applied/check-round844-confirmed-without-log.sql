-- Round 844 — READ-ONLY. Declarations that are "confirmed" but have NO "confirmed" line in the log (the confirm died halfway before Round 844), and what is missing.
select d.id, d.song_title, d.performer, d.confirmed_at,
       (select p.name from public.profiles p where p.id = d.confirmed_by) as confirmed_by_name,
       d.release_id is not null as has_product, d.pdf_url is not null as has_pdf_url,
       (select count(*) from public.rights_declaration_log l where l.declaration_id = d.id and l.action = 'confirmed') as confirmed_log_lines,
       (select count(*) from public.release_info_forms f where f.release_id = d.release_id and f.docs ? 'info_docx') as has_word_docs
from public.rights_declarations d
where d.status = 'confirmed'
  and not exists (select 1 from public.rights_declaration_log l where l.declaration_id = d.id and l.action = 'confirmed')
order by d.confirmed_at desc;
