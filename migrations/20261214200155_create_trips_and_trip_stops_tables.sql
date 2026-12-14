-- Saved trips and their pinned rest stops.
-- Owners manage their rows; anyone may read a trip that is public.

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  title text not null,
  origin_label text not null,
  origin_lat double precision not null,
  origin_lng double precision not null,
  dest_label text not null,
  dest_lat double precision not null,
  dest_lng double precision not null,
  departure_mins integer not null check (departure_mins between 0 and 1439),
  avoid_tolls boolean not null default false,
  stop_interval_hrs numeric(2,1) not null default 2.5 check (stop_interval_hrs > 0),
  is_public boolean not null default false,
  share_slug text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index trips_user_id_idx on public.trips (user_id);

create table public.trip_stops (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  user_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  stop_order integer not null,
  name text not null,
  highway text,
  category text not null check (category in ('coffee', 'fuel', 'food', 'ev', 'rest')),
  lat double precision not null,
  lng double precision not null,
  drive_offset_mins integer not null,
  is_skipped boolean not null default false,
  unique (trip_id, stop_order)
);

create index trip_stops_trip_id_idx on public.trip_stops (trip_id);
create index trip_stops_user_id_idx on public.trip_stops (user_id);

alter table public.trips enable row level security;
alter table public.trip_stops enable row level security;

-- trips: owners get full access; anyone may read a public trip
create policy trips_select_owner on public.trips for select
  to authenticated using ((select auth.uid()) = user_id);
create policy trips_select_public on public.trips for select
  to anon, authenticated using (is_public = true);
create policy trips_insert_owner on public.trips for insert
  to authenticated with check ((select auth.uid()) = user_id);
create policy trips_update_owner on public.trips for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy trips_delete_owner on public.trips for delete
  to authenticated using ((select auth.uid()) = user_id);

-- trip_stops: owners manage their own stops; anyone may read stops of public trips
create policy trip_stops_select_owner on public.trip_stops for select
  to authenticated using ((select auth.uid()) = user_id);
create policy trip_stops_select_public on public.trip_stops for select
  to anon, authenticated
  using (exists (
    select 1 from public.trips t
    where t.id = trip_id and t.is_public = true
  ));
create policy trip_stops_insert_owner on public.trip_stops for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.trips t
      where t.id = trip_id and t.user_id = (select auth.uid())
    )
  );
create policy trip_stops_update_owner on public.trip_stops for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy trip_stops_delete_owner on public.trip_stops for delete
  to authenticated using ((select auth.uid()) = user_id);

-- The Data API reaches a table only after a grant; RLS then filters the rows.
grant select on public.trips, public.trip_stops to anon;
grant select, insert, update, delete on public.trips, public.trip_stops to authenticated;
