-- Round 800 — a Lyricist on the product (Detail tab). LabelMaster requires one; before this it only existed inside the release-info form.
alter table public.releases add column if not exists credit_lyricist text;
-- UNDO: alter table public.releases drop column credit_lyricist;
