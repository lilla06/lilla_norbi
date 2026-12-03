-- Vendég RSVP támogatás bejelentkezés nélkül.
-- Futtasd a Supabase SQL Editorban.

alter table public.guests
  add column if not exists email text;

alter table public.guests
  add column if not exists guest_token uuid not null default gen_random_uuid();

alter table public.guests
  alter column user_id drop not null;

create index if not exists guests_email_idx
  on public.guests (lower(email))
  where email is not null;

create or replace function public.submit_guest_rsvp(
  p_email text,
  p_guests jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  normalized_email text;
  guest_row jsonb;
  attending boolean;
begin
  normalized_email := lower(trim(p_email));

  if normalized_email is null or normalized_email = '' or normalized_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Érvénytelen email cím.';
  end if;

  if p_guests is null or jsonb_typeof(p_guests) <> 'array' or jsonb_array_length(p_guests) < 1 then
    raise exception 'Nincs visszajelezendő vendég.';
  end if;

  if jsonb_array_length(p_guests) > 10 then
    raise exception 'Legfeljebb 10 vendég adható meg.';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_guests) as guest_rows(guest_row)
    where trim(coalesce(guest_row->>'name', '')) = ''
  ) then
    raise exception 'Minden vendég nevét meg kell adni.';
  end if;

  select coalesce((p_guests->0->>'response')::boolean, false)
    into attending;

  perform pg_advisory_xact_lock(hashtextextended(normalized_email, 0));

  if exists (
    select 1
    from public.guests
    where lower(email) = normalized_email
  ) then
    raise exception 'Ehhez az email címhez már tartozik visszajelzés.';
  end if;

  for guest_row in select * from jsonb_array_elements(p_guests)
  loop
    insert into public.guests (
      user_id,
      email,
      name,
      response,
      allergies,
      accommodation_requested,
      accommodation_status
    )
    values (
      null,
      normalized_email,
      trim(coalesce(guest_row->>'name', '')),
      attending,
      case when attending then coalesce(guest_row->>'allergies', '') else '' end,
      case when attending then coalesce((guest_row->>'accommodation_requested')::boolean, false) else false end,
      'pending'
    );
  end loop;
end;
$$;

revoke all on function public.submit_guest_rsvp(text, jsonb) from public;
grant execute on function public.submit_guest_rsvp(text, jsonb) to anon, authenticated;

create or replace function public.save_user_rsvp(p_guests jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  account_id uuid := auth.uid();
  guest_row jsonb;
  attending boolean;
begin
  if account_id is null then
    raise exception 'Bejelentkezés szükséges a válasz mentéséhez.';
  end if;

  if p_guests is null or jsonb_typeof(p_guests) <> 'array' or jsonb_array_length(p_guests) < 1 then
    raise exception 'Nincs visszajelezendő vendég.';
  end if;

  if jsonb_array_length(p_guests) > 10 then
    raise exception 'Legfeljebb 10 vendég adható meg.';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_guests) as guest_rows(guest_row)
    where trim(coalesce(guest_row->>'name', '')) = ''
  ) then
    raise exception 'Minden vendég nevét meg kell adni.';
  end if;

  select coalesce((p_guests->0->>'response')::boolean, false)
    into attending;

  delete from public.guests
  where user_id = account_id;

  for guest_row in select * from jsonb_array_elements(p_guests)
  loop
    insert into public.guests (
      user_id,
      name,
      response,
      allergies,
      accommodation_requested,
      accommodation_status
    )
    values (
      account_id,
      trim(coalesce(guest_row->>'name', '')),
      attending,
      case when attending then coalesce(guest_row->>'allergies', '') else '' end,
      case when attending then coalesce((guest_row->>'accommodation_requested')::boolean, false) else false end,
      'pending'
    );
  end loop;
end;
$$;

revoke all on function public.save_user_rsvp(jsonb) from public, anon;
grant execute on function public.save_user_rsvp(jsonb) to authenticated;

create or replace function public.link_guest_rsvp_to_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email_confirmed_at is null then
    return new;
  end if;

  update public.guests
  set user_id = new.id
  where lower(email) = lower(coalesce(new.email, ''))
    and user_id is null;

  return new;
end;
$$;

drop trigger if exists link_guest_rsvp_to_user on auth.users;
create trigger link_guest_rsvp_to_user
  after insert or update of email_confirmed_at on auth.users
  for each row execute function public.link_guest_rsvp_to_user();
