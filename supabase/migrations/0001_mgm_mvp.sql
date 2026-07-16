create extension if not exists pgcrypto;

create table public.routes (
  id text primary key,
  route_hash text not null unique,
  chain_address text,
  name text not null,
  origin text not null,
  destination text not null,
  description text not null,
  fare_npr integer not null check (fare_npr >= 0),
  status text not null check (status in ('active', 'inactive', 'unknown')),
  confidence_bps integer not null default 0 check (confidence_bps between 0 and 10000),
  duration_minutes integer not null check (duration_minutes > 0),
  color text not null,
  geometry_json jsonb not null default '[]'::jsonb,
  is_demo boolean not null default true,
  last_verified_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.route_stops (
  id text primary key,
  route_id text not null references public.routes(id) on delete cascade,
  name text not null,
  latitude double precision not null,
  longitude double precision not null,
  stop_order integer not null,
  is_demo boolean not null default true,
  created_at timestamptz not null default now(),
  unique (route_id, stop_order)
);

create table public.claims (
  id uuid primary key default gen_random_uuid(),
  chain_address text unique,
  route_id text not null references public.routes(id),
  claim_id_on_chain bigint,
  submitter_wallet text not null,
  claim_type text not null check (claim_type in ('fare', 'route_status', 'stop_status', 'delay', 'crowd_level', 'road_issue')),
  value_text text not null,
  note text not null default '',
  payload_hash text not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  confirmation_weight bigint not null default 0,
  challenge_weight bigint not null default 0,
  verification_count integer not null default 0,
  transaction_signature text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  finalized_at timestamptz
);

create table public.verifications (
  id uuid primary key default gen_random_uuid(),
  chain_address text unique,
  claim_id uuid not null references public.claims(id) on delete cascade,
  verifier_wallet text not null,
  choice text not null check (choice in ('confirm', 'challenge')),
  weight bigint not null,
  transaction_signature text,
  created_at timestamptz not null default now(),
  unique (claim_id, verifier_wallet)
);

create table public.contributor_profiles (
  wallet text primary key,
  chain_address text unique,
  reputation_score integer not null default 100,
  submitted_claims bigint not null default 0,
  accepted_claims bigint not null default 0,
  rejected_claims bigint not null default 0,
  correct_verifications bigint not null default 0,
  incorrect_verifications bigint not null default 0,
  reward_points bigint not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.routes enable row level security;
alter table public.route_stops enable row level security;
alter table public.claims enable row level security;
alter table public.verifications enable row level security;
alter table public.contributor_profiles enable row level security;

create policy "routes are publicly readable" on public.routes for select to anon, authenticated using (true);
create policy "stops are publicly readable" on public.route_stops for select to anon, authenticated using (true);
create policy "indexed claims are publicly readable" on public.claims for select to anon, authenticated using (true);
create policy "indexed verifications are publicly readable" on public.verifications for select to anon, authenticated using (true);
create policy "profiles are publicly readable" on public.contributor_profiles for select to anon, authenticated using (true);

grant select on public.routes, public.route_stops, public.claims, public.verifications, public.contributor_profiles to anon, authenticated;
