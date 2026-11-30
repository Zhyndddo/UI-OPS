-- Round 725 — Stream workstation: per-track note (same Auto note / Copy cell as the product row)
alter table public.release_track_stream_metrics add column if not exists stream_note text;
