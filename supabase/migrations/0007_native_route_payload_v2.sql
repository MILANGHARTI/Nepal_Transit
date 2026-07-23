alter table public.native_routes
  drop constraint if exists native_routes_payload_version_check;

alter table public.native_routes
  add constraint native_routes_payload_version_check
  check (payload_version in (1, 2));

comment on column public.native_routes.payload_version is
  'Canonical Native Route payload contract. Version 1 preserves legacy hashes; version 2 commits normalized contributor guidance at each ordered point.';
