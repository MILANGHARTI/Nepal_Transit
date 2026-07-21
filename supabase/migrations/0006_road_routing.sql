alter table public.native_route_waypoints
  add column waypoint_behavior text not null default 'stop'
  check (waypoint_behavior in ('pass-through', 'stop'));

alter table public.native_route_waypoints
  drop constraint native_route_waypoints_waypoint_order_check;

alter table public.native_route_waypoints
  add constraint native_route_waypoints_waypoint_order_check
  check (waypoint_order between 0 and 11);

create or replace function public.mgm_native_route_waypoint_limit()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if exists (
    select 1
    from public.native_route_waypoints
    where route_id = new.route_id
      and waypoint_order = new.waypoint_order
  ) then
    return new;
  end if;
  if (
    select count(*)
    from public.native_route_waypoints
    where route_id = new.route_id
  ) >= 12 then
    raise exception 'A Native Route can contain at most 12 points';
  end if;
  return new;
end;
$$;

comment on column public.native_route_waypoints.waypoint_behavior is
  'Contributor-reviewed routing intent: pass through the point or create a stop. Included in the canonical off-chain payload hash.';
