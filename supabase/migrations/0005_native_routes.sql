create table public.native_routes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) <= 120),
  payload_version smallint not null default 1 check (payload_version = 1),
  origin_reference text not null check (char_length(origin_reference) between 1 and 512),
  destination_reference text not null check (char_length(destination_reference) between 1 and 512),
  origin_place_id text check (origin_place_id is null or char_length(origin_place_id) between 1 and 512),
  destination_place_id text check (destination_place_id is null or char_length(destination_place_id) between 1 and 512),
  origin_label text not null check (char_length(origin_label) between 1 and 140),
  destination_label text not null check (char_length(destination_label) between 1 and 140),
  travel_mode text not null
    check (travel_mode in ('walking', 'bicycle', 'motorbike', 'car', 'bus', 'microbus', 'tempo', 'mixed')),
  estimated_duration_minutes integer not null
    check (estimated_duration_minutes between 1 and 1440),
  estimated_cost_npr integer not null check (estimated_cost_npr between 0 and 1000000),
  long_journey boolean not null default false,
  best_travel_time text check (best_travel_time is null or char_length(best_travel_time) between 1 and 120),
  accessibility_info text check (accessibility_info is null or char_length(accessibility_info) between 1 and 300),
  traffic_warning text check (traffic_warning is null or char_length(traffic_warning) between 1 and 300),
  road_condition_warning text check (road_condition_warning is null or char_length(road_condition_warning) between 1 and 300),
  local_tip text check (local_tip is null or char_length(local_tip) between 1 and 300),
  description text check (description is null or char_length(description) between 1 and 500),
  submitter_wallet text not null check (submitter_wallet ~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$'),
  submitter_reputation integer not null default 100 check (submitter_reputation between 1 and 1000),
  canonical_payload_hash text not null check (canonical_payload_hash ~ '^[0-9a-f]{64}$'),
  chain_proposal_address text unique
    check (chain_proposal_address is null or chain_proposal_address ~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$'),
  transaction_signature text unique
    check (transaction_signature is null or transaction_signature ~ '^[1-9A-HJ-NP-Za-km-z]{64,100}$'),
  status text not null default 'pending'
    check (status in ('draft', 'pending', 'verified', 'rejected', 'archived')),
  confirmation_count integer not null default 0 check (confirmation_count >= 0),
  challenge_count integer not null default 0 check (challenge_count >= 0),
  trust_score integer not null default 0 check (trust_score between 0 and 100),
  like_count integer not null default 0 check (like_count >= 0),
  comment_count integer not null default 0 check (comment_count >= 0),
  last_confirmed_at timestamptz,
  last_submission_at timestamptz not null default now(),
  source_slot bigint check (source_slot is null or source_slot >= 0),
  chain_updated_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (canonical_payload_hash, is_demo),
  check (lower(origin_label) <> lower(destination_label)),
  check (estimated_duration_minutes <= 180 or long_journey),
  check (
    status not in ('verified', 'rejected')
    or is_demo
    or (
      chain_proposal_address is not null
      and source_slot is not null
      and chain_updated_at is not null
    )
  )
);

create table public.native_route_waypoints (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.native_routes(id) on delete cascade,
  waypoint_order smallint not null check (waypoint_order between 0 and 24),
  point_kind text not null check (point_kind in ('origin', 'waypoint', 'destination')),
  label text not null check (char_length(label) between 1 and 140),
  longitude double precision not null check (longitude between -180 and 180),
  latitude double precision not null check (latitude between -90 and 90),
  place_id text check (place_id is null or char_length(place_id) between 1 and 512),
  created_at timestamptz not null default now(),
  unique (route_id, waypoint_order)
);

create table public.native_route_verifications (
  id uuid primary key default gen_random_uuid(),
  chain_address text not null unique check (chain_address ~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$'),
  route_id uuid not null references public.native_routes(id) on delete cascade,
  proposal_address text not null check (proposal_address ~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$'),
  verifier_wallet text not null check (verifier_wallet ~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$'),
  choice text not null check (choice in ('confirm', 'challenge')),
  weight bigint not null check (weight between 10 and 200),
  transaction_signature text
    check (transaction_signature is null or transaction_signature ~ '^[1-9A-HJ-NP-Za-km-z]{64,100}$'),
  source_slot bigint not null check (source_slot >= 0),
  chain_updated_at timestamptz not null,
  created_at timestamptz not null,
  unique (route_id, verifier_wallet)
);

create table public.native_route_comments (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.native_routes(id) on delete cascade,
  author_wallet text not null check (author_wallet ~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$'),
  body text not null
    check (
      char_length(btrim(body)) between 1 and 300
      and body !~* '<[[:space:]]*/?[[:alpha:]]'
      and body !~* 'javascript:'
    ),
  like_count integer not null default 0 check (like_count >= 0),
  dislike_count integer not null default 0 check (dislike_count >= 0),
  report_count integer not null default 0 check (report_count >= 0),
  is_hidden boolean not null default false,
  request_nonce uuid not null unique,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.native_route_comment_reactions (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.native_route_comments(id) on delete cascade,
  wallet text not null check (wallet ~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$'),
  reaction text not null check (reaction in ('like', 'dislike')),
  request_nonce uuid not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (comment_id, wallet)
);

create table public.native_route_reports (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.native_route_comments(id) on delete cascade,
  reporter_wallet text not null check (reporter_wallet ~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$'),
  request_nonce uuid not null unique,
  created_at timestamptz not null default now(),
  unique (comment_id, reporter_wallet)
);

create table public.native_route_action_nonces (
  nonce uuid primary key,
  wallet text not null check (wallet ~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$'),
  action text not null check (action in ('publish', 'comment', 'delete-comment', 'report-comment', 'react')),
  consumed_at timestamptz not null default now()
);

create index native_routes_search_idx
  on public.native_routes (lower(origin_label), lower(destination_label), travel_mode, status);
create index native_routes_trust_idx
  on public.native_routes (status, trust_score desc, last_confirmed_at desc nulls last);
create index native_routes_submitter_rate_idx
  on public.native_routes (submitter_wallet, last_submission_at desc);
create index native_route_waypoints_route_idx
  on public.native_route_waypoints (route_id, waypoint_order);
create unique index native_route_waypoints_origin_unique_idx
  on public.native_route_waypoints (route_id) where point_kind = 'origin';
create unique index native_route_waypoints_destination_unique_idx
  on public.native_route_waypoints (route_id) where point_kind = 'destination';
create index native_route_verifications_proposal_idx
  on public.native_route_verifications (proposal_address, created_at desc);
create index native_route_comments_route_idx
  on public.native_route_comments (route_id, created_at desc);
create index native_route_comments_author_rate_idx
  on public.native_route_comments (author_wallet, created_at desc);
create index native_route_reactions_comment_idx
  on public.native_route_comment_reactions (comment_id);
create index native_route_reports_comment_idx
  on public.native_route_reports (comment_id);
create index native_route_action_nonces_cleanup_idx
  on public.native_route_action_nonces (consumed_at);

create or replace function public.mgm_guard_native_route_hash()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.canonical_payload_hash <> new.canonical_payload_hash
    or old.payload_version <> new.payload_version
    or old.submitter_wallet <> new.submitter_wallet
    or old.is_demo <> new.is_demo
    or old.chain_proposal_address is distinct from new.chain_proposal_address
    or old.transaction_signature is distinct from new.transaction_signature then
    raise exception 'Native Route trust identity is immutable';
  end if;
  return new;
end;
$$;

create trigger native_routes_guard_hash
before update on public.native_routes
for each row execute function public.mgm_guard_native_route_hash();

create or replace function public.mgm_native_route_waypoint_limit()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if not exists (
    select 1
    from public.native_route_waypoints
    where route_id = new.route_id
      and waypoint_order = new.waypoint_order
  ) and (
    select count(*)
    from public.native_route_waypoints
    where route_id = new.route_id
  ) >= 25 then
    raise exception 'A Native Route can contain at most 25 points';
  end if;
  return new;
end;
$$;

create trigger native_route_waypoints_limit
before insert on public.native_route_waypoints
for each row execute function public.mgm_native_route_waypoint_limit();

create or replace function public.mgm_native_route_comment_guard()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if exists (
    select 1
    from public.native_route_comments
    where author_wallet = new.author_wallet
      and created_at > new.created_at - interval '10 seconds'
      and created_at <= new.created_at
  ) then
    raise exception 'Comment cooldown is active';
  end if;
  new.body := regexp_replace(normalize(btrim(new.body), NFC), '[[:space:]]+', ' ', 'g');
  return new;
end;
$$;

create trigger native_route_comments_guard
before insert on public.native_route_comments
for each row execute function public.mgm_native_route_comment_guard();

create or replace function public.mgm_native_route_reaction_guard()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  comment_author text;
begin
  select author_wallet into comment_author
  from public.native_route_comments
  where id = new.comment_id and deleted_at is null;
  if comment_author is null then
    raise exception 'Comment is not available';
  end if;
  if new.reaction = 'like' and comment_author = new.wallet then
    raise exception 'A comment author cannot like their own comment';
  end if;
  return new;
end;
$$;

create trigger native_route_reactions_guard
before insert or update on public.native_route_comment_reactions
for each row execute function public.mgm_native_route_reaction_guard();

create or replace function public.mgm_native_route_report_guard()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.native_route_comments
    where id = new.comment_id and deleted_at is null
  ) then
    raise exception 'Comment is not available';
  end if;
  return new;
end;
$$;

create trigger native_route_reports_guard
before insert on public.native_route_reports
for each row execute function public.mgm_native_route_report_guard();

create or replace function public.mgm_refresh_native_route_comment_totals()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_comment uuid;
  target_route uuid;
begin
  if tg_op = 'DELETE' then
    target_comment := old.comment_id;
  else
    target_comment := new.comment_id;
  end if;
  select route_id into target_route
  from public.native_route_comments
  where id = target_comment;

  update public.native_route_comments
  set
    like_count = (
      select count(*) from public.native_route_comment_reactions
      where comment_id = target_comment and reaction = 'like'
    ),
    dislike_count = (
      select count(*) from public.native_route_comment_reactions
      where comment_id = target_comment and reaction = 'dislike'
    ),
    updated_at = now()
  where id = target_comment;

  update public.native_routes
  set
    like_count = coalesce((
      select sum(like_count) from public.native_route_comments
      where route_id = target_route and deleted_at is null
    ), 0),
    updated_at = now()
  where id = target_route;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger native_route_reactions_refresh_totals
after insert or update or delete on public.native_route_comment_reactions
for each row execute function public.mgm_refresh_native_route_comment_totals();

create or replace function public.mgm_refresh_native_route_report_totals()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_comment uuid;
begin
  if tg_op = 'DELETE' then
    target_comment := old.comment_id;
  else
    target_comment := new.comment_id;
  end if;
  update public.native_route_comments
  set
    report_count = (
      select count(*) from public.native_route_reports
      where comment_id = target_comment
    ),
    is_hidden = (
      select count(*) >= 3 from public.native_route_reports
      where comment_id = target_comment
    ),
    updated_at = now()
  where id = target_comment;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger native_route_reports_refresh_totals
after insert or delete on public.native_route_reports
for each row execute function public.mgm_refresh_native_route_report_totals();

create or replace function public.mgm_refresh_native_route_comment_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_route uuid;
begin
  if tg_op = 'DELETE' then
    target_route := old.route_id;
  else
    target_route := new.route_id;
  end if;
  update public.native_routes
  set
    comment_count = (
      select count(*) from public.native_route_comments
      where route_id = target_route and deleted_at is null
    ),
    like_count = coalesce((
      select sum(like_count) from public.native_route_comments
      where route_id = target_route and deleted_at is null
    ), 0),
    updated_at = now()
  where id = target_route;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger native_route_comments_refresh_count
after insert or update of deleted_at or delete on public.native_route_comments
for each row execute function public.mgm_refresh_native_route_comment_count();

alter table public.native_routes enable row level security;
alter table public.native_route_waypoints enable row level security;
alter table public.native_route_verifications enable row level security;
alter table public.native_route_comments enable row level security;
alter table public.native_route_comment_reactions enable row level security;
alter table public.native_route_reports enable row level security;
alter table public.native_route_action_nonces enable row level security;

create policy "Native Routes are publicly readable"
  on public.native_routes for select to anon, authenticated using (true);
create policy "Native Route waypoints are publicly readable"
  on public.native_route_waypoints for select to anon, authenticated using (true);
create policy "indexed Native Route verifications are publicly readable"
  on public.native_route_verifications for select to anon, authenticated using (true);
create policy "Native Route comments are publicly readable"
  on public.native_route_comments for select to anon, authenticated using (not is_hidden);

grant select on public.native_routes, public.native_route_waypoints,
  public.native_route_verifications
  to anon, authenticated;
grant select (
  id, route_id, author_wallet, body, like_count, dislike_count,
  report_count, is_demo, created_at, updated_at, deleted_at
) on public.native_route_comments to anon, authenticated;
revoke insert, update, delete on public.native_routes,
  public.native_route_waypoints, public.native_route_verifications,
  public.native_route_comments, public.native_route_comment_reactions,
  public.native_route_reports, public.native_route_action_nonces
  from anon, authenticated;
revoke all on function public.mgm_refresh_native_route_comment_totals() from public, anon, authenticated;
revoke all on function public.mgm_refresh_native_route_report_totals() from public, anon, authenticated;
revoke all on function public.mgm_refresh_native_route_comment_count() from public, anon, authenticated;

comment on table public.native_routes is
  'Searchable off-chain Native Route data. Final trust state is indexed from Solana Devnet.';
comment on table public.native_route_waypoints is
  'Contributor-reviewed MGM geometry; never raw GPS history or Google map tiles.';
comment on table public.native_route_comments is
  'Off-chain pseudonymous comments written only through the signed server gateway.';
comment on table public.native_route_action_nonces is
  'Replay protection for wallet-signed off-chain mutation requests.';
