-- Futtasd a Supabase SQL Editorban.
-- Az RSVP oldal vendégenként tárolja, hogy igényli-e a helyszíni szállást.
-- Az igényfelméréshez nincs döntés: pending állapotú, később admin felület/rendszer állítja.

alter table public.guests
  add column if not exists accommodation_requested boolean not null default false;

alter table public.guests
  add column if not exists accommodation_status text not null default 'pending'
    check (accommodation_status in ('pending', 'assigned', 'declined'));

comment on column public.guests.accommodation_requested is
  'A vendég igényelte-e a helyszíni szállást az RSVP során.';

comment on column public.guests.accommodation_status is
  'Helyszíni szállásigény kezelési állapota: pending/assigned/declined.';

create index if not exists guests_accommodation_requested_idx
  on public.guests (accommodation_requested)
  where accommodation_requested = true;

create index if not exists guests_accommodation_status_idx
  on public.guests (accommodation_status);
