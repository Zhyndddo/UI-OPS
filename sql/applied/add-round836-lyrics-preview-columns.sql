-- Round 836 — keep the lyrics and the TikTok preview time the artist typed on the release-info form (it used to stay only in the form/doc).
-- Single / whole product: releases.lyrics_text + releases.preview_time. EP / Album: per track on release_tracks.lyrics + release_tracks.preview_time.
-- Safe to re-run; the app works without it (it simply skips these fields).
alter table public.releases add column if not exists lyrics_text text;
alter table public.releases add column if not exists preview_time text;
alter table public.release_tracks add column if not exists lyrics text;
alter table public.release_tracks add column if not exists preview_time text;
-- UNDO: alter table public.releases drop column lyrics_text, drop column preview_time; alter table public.release_tracks drop column lyrics, drop column preview_time;
