alter table public.routes
  drop constraint if exists routes_status_check;

alter table public.routes
  add constraint routes_status_check
  check (status in ('active', 'inactive', 'delayed', 'unknown'));

alter table public.routes
  add column if not exists crowd_level text not null default 'moderate'
    check (crowd_level in ('low', 'moderate', 'busy')),
  add column if not exists delay_minutes integer not null default 0
    check (delay_minutes between 0 and 240),
  add column if not exists road_warning text
    check (road_warning is null or char_length(road_warning) <= 240);

create index if not exists routes_origin_destination_idx
  on public.routes (lower(origin), lower(destination));

create index if not exists route_stops_route_order_idx
  on public.route_stops (route_id, stop_order);

comment on column public.routes.geometry_json is
  'Demonstration display geometry stored off-chain. Never raw user travel history.';
