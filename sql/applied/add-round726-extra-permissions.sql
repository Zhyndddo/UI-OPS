-- Round 726: per-person extra permissions (Config > Team > "Quyền" popup).
-- A list of capability ids (see lib/capabilities.js) granted ON TOP of the person's role.
alter table public.profiles add column if not exists extra_permissions text[] not null default '{}';
