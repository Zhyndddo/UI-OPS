-- Round 754 — Ma Sói: the morning vote has NO time limit any more (the date/deadline check is switched off, not deleted).
-- Why: the old rule ended the day at the next 19:00 Vietnam time; when the night finished near 19:00 only 2 votes were counted -> tie -> re-vote.
-- Now the day (and the re-vote) closes only when every alive player has voted. Night deadlines are NOT touched.
-- TO PUT THE DEADLINE BACK: run the two ORIGINAL blocks at the bottom of this file.

-- 1) day: no deadline (phase_ends_at = null -> ms_advance never treats it as expired)
create or replace function public.ms_begin_day(g uuid, t timestamptz) returns void
language plpgsql as $$
begin
  update public.ms_games set status = 'running', phase = 'day', stage = 1, phase_no = phase_no + 1,
    phase_started_at = t,
    phase_ends_at = null,  -- DEADLINE OFF. original: public.ms_next_hour(t, 19, 0)
    ctx = case when ctx ? 'silenced' then jsonb_build_object('silenced', ctx->'silenced') else '{}'::jsonb end where id = g;
end $$;

-- 2) re-vote: no deadline either (patches ms_resolve_day in place)
do $$
declare def text;
begin
  select pg_get_functiondef('public.ms_resolve_day(uuid,timestamptz)'::regprocedure) into def;
  if position('phase_ends_at = greatest(t, now()) + interval ''2 hours''' in def) = 0 then
    raise notice 'ms_resolve_day: re-vote deadline line not found (already patched?)';
  else
    def := replace(def, 'phase_ends_at = greatest(t, now()) + interval ''2 hours''', 'phase_ends_at = null /* DEADLINE OFF. original: greatest(t, now()) + interval ''2 hours'' */');
    execute def;
  end if;
end $$;

-- 3) the game that is running right now: take its current day/re-vote deadline off too
update public.ms_games set phase_ends_at = null where status = 'running' and phase in ('day','runoff');

-- ================= ORIGINAL blocks (to restore the deadline) =================
-- create or replace function public.ms_begin_day(g uuid, t timestamptz) returns void
-- language plpgsql as $$
-- begin
--   update public.ms_games set status = 'running', phase = 'day', stage = 1, phase_no = phase_no + 1,
--     phase_started_at = t, phase_ends_at = public.ms_next_hour(t, 19, 0),
--     ctx = case when ctx ? 'silenced' then jsonb_build_object('silenced', ctx->'silenced') else '{}'::jsonb end where id = g;
-- end $$;
-- and in ms_resolve_day replace  phase_ends_at = null  (re-vote update) with  phase_ends_at = greatest(t, now()) + interval '2 hours'
