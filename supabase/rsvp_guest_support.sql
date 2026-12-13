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
    from jsonb_array_elements(p_guests) as guest_rows(input_guest)
    where trim(coalesce(guest_rows.input_guest->>'name', '')) = ''
  ) then
    raise exception 'Minden vendég nevét meg kell adni.';
  end if;

  if exists (
    select 1
    from auth.users
    where lower(email) = normalized_email
      and email_confirmed_at is not null
  ) then
    raise exception 'Ehhez az email címhez már tartozik fiók. Kérjük, jelentkezz be.';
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
  existing_guest_ids bigint[];
  existing_guest_id bigint;
  guest_index bigint;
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
    from jsonb_array_elements(p_guests) as guest_rows(input_guest)
    where trim(coalesce(guest_rows.input_guest->>'name', '')) = ''
  ) then
    raise exception 'Minden vendég nevét meg kell adni.';
  end if;

  select coalesce((p_guests->0->>'response')::boolean, false)
    into attending;

  perform pg_advisory_xact_lock(hashtextextended(account_id::text, 0));

  perform 1
  from public.guests
  where user_id = account_id
  for update;

  select coalesce(array_agg(id order by id), array[]::bigint[])
    into existing_guest_ids
  from public.guests
  where user_id = account_id;

  for guest_row, guest_index in
    select submitted.guest_row, submitted.guest_index
    from jsonb_array_elements(p_guests) with ordinality as submitted(guest_row, guest_index)
  loop
    if guest_index <= cardinality(existing_guest_ids) then
      existing_guest_id := existing_guest_ids[guest_index];

      update public.guests
      set name = trim(coalesce(guest_row->>'name', '')),
          response = attending,
          allergies = case when attending then coalesce(guest_row->>'allergies', '') else '' end,
          accommodation_requested = case when attending then coalesce((guest_row->>'accommodation_requested')::boolean, false) else false end,
          accommodation_status = case
            when attending and coalesce((guest_row->>'accommodation_requested')::boolean, false)
              then accommodation_status
            else 'pending'
          end
      where id = existing_guest_id
        and user_id = account_id;
    else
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
    end if;
  end loop;

  if cardinality(existing_guest_ids) > jsonb_array_length(p_guests) then
    for guest_index in jsonb_array_length(p_guests) + 1 .. cardinality(existing_guest_ids)
    loop
      delete from public.guests
      where id = existing_guest_ids[guest_index]
        and user_id = account_id;
    end loop;
  end if;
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

update public.guests guest
set user_id = account.id
from auth.users account
where guest.user_id is null
  and guest.email is not null
  and account.email_confirmed_at is not null
  and lower(guest.email) = lower(account.email)
  and not exists (
    select 1
    from public.guests existing
    where existing.user_id = account.id
  );
