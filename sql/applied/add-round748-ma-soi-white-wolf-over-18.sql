-- Round 748 — Ma Sói: the Sói trắng (white wolf) is only dealt when the game has MORE than 18 players (19+).
-- With 18 or fewer players the wolf seats are: Sói, Sói con, Nhà chiêm tinh (scryer), then a plain Sói.
-- Wolf total stays at most one third of the players (n / 3, rounded down, never above 4).
-- Only the wolf-seat line in ms_start() is patched in place (nothing else retyped). Re-runnable.
do $$
declare r record; d text; n int := 0;
  old_loop text := 'for i in 1..wolves loop roles := array_append(roles, (array[''wolf'',''whitewolf'',''wolfcub'',''scryer''])[i]); end loop;';
  new_loop text := 'for i in 1..wolves loop roles := array_append(roles, (case when n > 18 then array[''wolf'',''whitewolf'',''wolfcub'',''scryer''] else array[''wolf'',''wolfcub'',''scryer'',''wolf''] end)[i]); end loop;';
begin
  for r in select p.oid from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname = 'ms_start' loop
    d := pg_get_functiondef(r.oid);
    if position(old_loop in d) > 0 then
      execute replace(d, old_loop, new_loop);
      n := n + 1;
    end if;
  end loop;
  raise notice 'ms_start patched: % function(s) (0 = already patched or not found)', n;
end $$;

-- check (read-only): both must be true
select position('n > 18 then array[''wolf'',''whitewolf''' in pg_get_functiondef(p.oid)) > 0 as white_wolf_gate_in,
       position('least(greatest(1, n / 3), 4)' in pg_get_functiondef(p.oid)) > 0 as one_third_cap_in
from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname = 'ms_start';
