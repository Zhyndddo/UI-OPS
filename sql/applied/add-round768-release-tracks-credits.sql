-- Round 768 — optional per-track credits on a product (filled by hand, or imported from a rights declaration / release-info form).
-- Safe to re-run.
alter table public.release_tracks add column if not exists composer text;
alter table public.release_tracks add column if not exists lyricist text;
alter table public.release_tracks add column if not exists producer text;
alter table public.release_tracks add column if not exists mixer text;
-- UNDO: alter table public.release_tracks drop column composer, drop column lyricist, drop column producer, drop column mixer;
