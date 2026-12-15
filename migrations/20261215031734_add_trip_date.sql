-- add trip date
-- The day the trip happens; past travel is anything before today.
alter table public.trips
  add column trip_date date not null default current_date;
