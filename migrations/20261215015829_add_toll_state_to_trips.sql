-- add toll state to trips
-- Reminder preference, settled status, and the toll plazas detected on the route.
alter table public.trips
  add column toll_reminder_enabled boolean not null default true,
  add column toll_status text not null default 'none'
    check (toll_status in ('none', 'unpaid', 'paid')),
  add column detected_tolls jsonb not null default '[]'::jsonb
    check (jsonb_typeof(detected_tolls) = 'array');
