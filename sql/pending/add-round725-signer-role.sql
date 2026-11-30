-- Round 725 — the sender's role / position (free text) on a rights declaration
alter table public.rights_declarations add column if not exists signer_role text;
