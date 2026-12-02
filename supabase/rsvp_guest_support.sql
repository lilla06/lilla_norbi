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
  attending boolean;egin
  normalized_email := lower(trim(p_email));

  if normalized_email = '' or normalized_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Érvénytelen email cím.';
  end if;

  if p_guests is null or jsonb_typeof(p_guests) <> 'array' or jsonb_array_length(p_guests) < 1 then
    raise exception 'Nincs visszajelezendő vendég.';
  end if;

  select coalesce((p_guests->0->>'response')::boolean, false)
    into attending;

  delete from public.guests
  where lower(email) = normalized_email
    and user_id is null;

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

grant execute on function public.submit_guest_rsvp(text, jsonb) to anon, authenticated;

create or replace function public.link_guest_rsvp_to_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.guests
  set user_id = new.id
  where lower(email) = lower(coalesce(new.email, ''))
    and user_id is null;

  return new;
end;
$$;

drop trigger if exists link_guest_rsvp_to_user on auth.users;
create trigger link_guest_rsvp_to_user
  after insert on auth.users
  for each row execute function public.link_guest_rsvp_to_user();
