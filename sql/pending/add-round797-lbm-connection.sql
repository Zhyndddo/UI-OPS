-- Round 797 — LabelMaster (LBM) connection from the web app. Re-runnable.
-- Each person connects THEIR OWN LBM "AI app" connection (LBM → Settings → AI apps). Their connection URL and tokens are stored ENCRYPTED
-- (key = env LBM_TOKEN_KEY) and only the server (service role) can read them. Nobody who has not connected can make the app act in LBM.
create table if not exists public.lbm_connections (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  mcp_url_enc text not null,
  client_enc text,            -- OAuth client registration (encrypted)
  tokens_enc text,            -- access / refresh token (encrypted)
  pending_enc text,           -- state + PKCE verifier while the browser sign-in is open (encrypted)
  connected_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.lbm_connections enable row level security;
revoke all on public.lbm_connections from anon, authenticated;
grant all on public.lbm_connections to service_role;

-- cached LBM state on the release (link_lbm already exists and holds the LBM page URL)
alter table public.releases add column if not exists lbm_product_id bigint;
alter table public.releases add column if not exists lbm_status text;
alter table public.releases add column if not exists lbm_deliveries jsonb;
alter table public.releases add column if not exists lbm_checked_at timestamptz;
create index if not exists releases_lbm_product_id on public.releases (lbm_product_id) where lbm_product_id is not null;
