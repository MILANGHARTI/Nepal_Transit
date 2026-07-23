alter table public.native_route_comments
  add column target_point_key text;

alter table public.native_route_comments
  add constraint native_route_comments_target_point_key_check
    check (
      target_point_key is null
      or char_length(btrim(target_point_key)) between 1 and 80
    ),
  add constraint native_route_comments_target_waypoint_fk
    foreign key (route_id, target_point_key)
    references public.native_route_waypoints (route_id, point_key);

create index native_route_comments_target_idx
  on public.native_route_comments (route_id, target_point_key, created_at desc);

grant select (target_point_key)
  on public.native_route_comments to anon, authenticated;

comment on column public.native_route_comments.target_point_key is
  'Null means the complete route; otherwise the comment targets a stable point key on the same route.';
