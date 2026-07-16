alter table public.claims
  alter column claim_id_on_chain type numeric(20, 0)
  using claim_id_on_chain::numeric,
  add column if not exists source_slot bigint,
  add column if not exists chain_updated_at timestamptz;

alter table public.verifications
  add column if not exists source_slot bigint,
  add column if not exists chain_updated_at timestamptz;

alter table public.contributor_profiles
  add column if not exists source_slot bigint,
  add column if not exists chain_updated_at timestamptz;

create index if not exists claims_route_status_created_idx
  on public.claims (route_id, status, created_at desc);

create index if not exists claims_submitter_created_idx
  on public.claims (submitter_wallet, created_at desc);

create index if not exists verifications_verifier_created_idx
  on public.verifications (verifier_wallet, created_at desc);

comment on column public.claims.source_slot is
  'Confirmed Devnet slot observed by the server-side account indexer.';

comment on column public.claims.chain_updated_at is
  'Indexer observation time; Solana remains the source of truth.';
