-- Round 749 — Ma Sói: join with an alias, and public guests (no account).
-- A guest has no profile row: the server gives them a signed random id and uses it as profile_id (ms_players.profile_id has no foreign key).
-- p_alias = the name shown in the game (null = use the account name). Names must be unique in a game (case-insensitive). Max 30 players. Re-runnable.
drop function if exists public.ms_join(uuid);
create or replace function public.ms_join(p_profile uuid, p_alias text default null, p_guest boolean default false) returns jsonb
language plpgsql as $$
declare gid uuid; gm public.ms_games; nm text; n int;
begin
  gid := public.ms_active();
  if gid is null then return jsonb_build_object('error','Chưa có ván chơi nào để tham gia.'); end if;
  select * into gm from public.ms_games where id = gid for update;
  if gm.status <> 'lobby' then return jsonb_build_object('error','Ván chơi đã bắt đầu, hẹn ván sau nhé.'); end if;
  if exists (select 1 from public.ms_players where game_id = gid and profile_id = p_profile) then return jsonb_build_object('ok', true); end if;
  if nullif(trim(coalesce(p_alias,'')),'') is not null then
    nm := left(trim(p_alias), 24);
  elsif p_guest then
    return jsonb_build_object('error','Hãy nhập biệt danh để tham gia.');
  else
    select coalesce(nullif(trim(name),''), split_part(email,'@',1)) into nm from public.profiles where id = p_profile;
    if nm is null then return jsonb_build_object('error','Không tìm thấy tài khoản.'); end if;
  end if;
  if exists (select 1 from public.ms_players where game_id = gid and lower(name) = lower(nm)) then return jsonb_build_object('error','Tên "' || nm || '" đã có người dùng, hãy chọn tên khác.'); end if;
  select count(*) into n from public.ms_players where game_id = gid;
  if n >= 30 then return jsonb_build_object('error','Làng đã đủ 30 người.'); end if;
  insert into public.ms_players (game_id, profile_id, name) values (gid, p_profile, nm);
  select count(*) into n from public.ms_players where game_id = gid;
  if gm.auto_start_count > 0 and n >= gm.auto_start_count then return public.ms_start(p_profile, false); end if;
  return jsonb_build_object('ok', true);
end $$;

-- check (read-only): one row, the new 3-argument function
select pg_get_function_identity_arguments(p.oid) as join_signature from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname = 'ms_join';
