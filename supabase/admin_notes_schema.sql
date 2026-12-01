-- Futtasd a Supabase SQL Editorban.

create table if not exists public.admin_notes (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',
  content text not null default '',
  is_pinned boolean not null default false,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists admin_notes_updated_at_idx
  on public.admin_notes (updated_at desc);

create index if not exists admin_notes_pinned_idx
  on public.admin_notes (is_pinned desc, updated_at desc);

alter table public.admin_notes enable row level security;

create or replace function public.set_admin_notes_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_admin_notes_updated_at on public.admin_notes;
create trigger set_admin_notes_updated_at
before update on public.admin_notes
for each row execute function public.set_admin_notes_updated_at();

do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='admin_notes' and policyname='admin_notes_select_admin') then
    create policy admin_notes_select_admin on public.admin_notes for select to authenticated
    using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='admin_notes' and policyname='admin_notes_insert_admin') then
    create policy admin_notes_insert_admin on public.admin_notes for insert to authenticated
    with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='admin_notes' and policyname='admin_notes_update_admin') then
    create policy admin_notes_update_admin on public.admin_notes for update to authenticated
    using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
    with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='admin_notes' and policyname='admin_notes_delete_admin') then
    create policy admin_notes_delete_admin on public.admin_notes for delete to authenticated
    using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
  end if;
end $$;
