-- Round 863 — "Đề xuất sửa" on a Phái sinh form AFTER AR has taken it (like Suggesting mode in Google Docs).
-- The sender edits a copy; the field-by-field differences are stored here; AR accepts / rejects each one. Re-runnable.
-- Service role only (RLS on, no policies): the browser never reads or writes this table.
create table if not exists public.phai_sinh_changes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  submission_id uuid not null references public.phai_sinh_submissions(id) on delete cascade,
  code text not null,
  contact_email text not null,
  reason text,
  changes jsonb not null,                 -- [{ path, label, kind: "set"|"add_track"|"remove_track", old, new, status: "pending"|"accepted"|"rejected" }]
  status text not null default 'pending' check (status in ('pending','partial','accepted','rejected')),
  is_demo boolean not null default false,
  decided_by text,
  decided_at timestamptz
);
create index if not exists phai_sinh_changes_sub on public.phai_sinh_changes (submission_id, created_at desc);
create index if not exists phai_sinh_changes_status on public.phai_sinh_changes (status, created_at desc);
alter table public.phai_sinh_changes enable row level security;
revoke all on public.phai_sinh_changes from anon, authenticated;
grant all on public.phai_sinh_changes to service_role;

-- check (read-only)
select count(*) as change_requests from public.phai_sinh_changes;
