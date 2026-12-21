-- Round 828 — releases.label is a text copy of labels.label_name. Keep them in step whenever the label list changes (rename or "Contract Signed"),
-- whichever page or script made the change. Safe to re-run.

-- STEP 1 — see what is out of step right now (labels still shown with "HĐ - " on releases although the list says the contract is signed, or renamed)
select r.id, r.did, r.title, r.label as dang_hien_tren_release, l.label_name as ten_hien_tai_trong_danh_sach
from releases r
join labels l on btrim(l.label_name) = btrim(regexp_replace(r.label, '^HĐ - ', ''))
where r.label like 'HĐ - %' and l.contract_signed
order by r.title
limit 200;

-- STEP 2 — one-time backfill (same rule): releases whose label is "HĐ - <name>" but the list now has <name> as signed
begin;
update releases r set label = l.label_name
from labels l
where r.label like 'HĐ - %' and l.contract_signed and btrim(l.label_name) = btrim(regexp_replace(r.label, '^HĐ - ', ''));
rollback;   -- change to commit; once STEP 1 looks right and the row count is what you expect

-- STEP 3 — trigger: from now on any change of labels.label_name is copied to the releases that carried the old name
create or replace function public.labels_cascade_release_label() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.label_name is distinct from old.label_name then
    update public.releases set label = new.label_name where label = old.label_name;
  end if;
  return new;
end $$;

drop trigger if exists trg_labels_cascade_release_label on public.labels;
create trigger trg_labels_cascade_release_label
after update of label_name on public.labels
for each row execute function public.labels_cascade_release_label();
