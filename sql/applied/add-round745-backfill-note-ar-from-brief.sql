-- Round 745 — releases created from the New Release form / bulk import kept their "Next Step Note" only in the old `brief` column,
-- but the detail page shows note_ar. Copy it over where AR's note is still empty. Safe to re-run.
update public.releases set note_ar = brief
where coalesce(trim(note_ar), '') = '' and coalesce(trim(brief), '') <> '';
-- UNDO: not needed (brief is untouched).
