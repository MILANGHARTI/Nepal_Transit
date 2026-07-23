alter table public.native_route_waypoints
  add column point_key text,
  add column guidance_note text;

update public.native_route_waypoints
set point_key = id::text
where point_key is null;

alter table public.native_route_waypoints
  alter column point_key set not null,
  add constraint native_route_waypoints_point_key_check
    check (char_length(btrim(point_key)) between 1 and 80),
  add constraint native_route_waypoints_guidance_note_check
    check (
      guidance_note is null
      or (
        char_length(btrim(guidance_note)) between 1 and 300
        and guidance_note !~* '<[[:space:]]*/?[[:alpha:]]'
        and guidance_note !~* 'javascript:'
      )
    ),
  add constraint native_route_waypoints_route_point_key_unique
    unique (route_id, point_key);

comment on column public.native_route_waypoints.point_key is
  'Stable contributor point ID used by canonical payloads and point-targeted discussion.';

comment on column public.native_route_waypoints.guidance_note is
  'Optional normalized contributor guidance for this important point. Dense provider geometry is not stored here.';
