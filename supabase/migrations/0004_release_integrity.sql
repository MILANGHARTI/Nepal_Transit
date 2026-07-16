alter table public.routes
  add constraint routes_hash_format_check
    check (route_hash ~ '^[0-9a-f]{64}$'),
  add constraint routes_color_format_check
    check (color ~ '^#[0-9A-Fa-f]{6}$');

alter table public.claims
  add constraint claims_chain_id_range_check
    check (
      claim_id_on_chain is null
      or claim_id_on_chain between 0 and 18446744073709551615
    ),
  add constraint claims_payload_hash_format_check
    check (payload_hash ~ '^[0-9a-f]{64}$'),
  add constraint claims_nonnegative_totals_check
    check (
      confirmation_weight >= 0
      and challenge_weight >= 0
      and verification_count >= 0
    ),
  add constraint claims_source_slot_check
    check (source_slot is null or source_slot >= 0),
  add constraint claims_chain_address_format_check
    check (
      chain_address is null
      or chain_address ~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$'
    ),
  add constraint claims_signature_format_check
    check (
      transaction_signature is null
      or transaction_signature ~ '^[1-9A-HJ-NP-Za-km-z]{64,100}$'
    );

alter table public.verifications
  add constraint verifications_weight_range_check
    check (weight between 10 and 200),
  add constraint verifications_source_slot_check
    check (source_slot is null or source_slot >= 0),
  add constraint verifications_chain_address_format_check
    check (
      chain_address is null
      or chain_address ~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$'
    ),
  add constraint verifications_signature_format_check
    check (
      transaction_signature is null
      or transaction_signature ~ '^[1-9A-HJ-NP-Za-km-z]{64,100}$'
    );

alter table public.contributor_profiles
  drop column if exists reward_points,
  add constraint contributor_profiles_reputation_range_check
    check (reputation_score between 1 and 1000),
  add constraint contributor_profiles_nonnegative_totals_check
    check (
      submitted_claims >= 0
      and accepted_claims >= 0
      and rejected_claims >= 0
      and correct_verifications >= 0
      and incorrect_verifications >= 0
    ),
  add constraint contributor_profiles_source_slot_check
    check (source_slot is null or source_slot >= 0),
  add constraint contributor_profiles_chain_address_format_check
    check (
      chain_address is null
      or chain_address ~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$'
    );

create unique index if not exists claims_transaction_signature_unique_idx
  on public.claims (transaction_signature)
  where transaction_signature is not null;

create unique index if not exists verifications_transaction_signature_unique_idx
  on public.verifications (transaction_signature)
  where transaction_signature is not null;

comment on column public.claims.transaction_signature is
  'Optional confirmed Devnet signature. Account-scan indexing cannot recover historical signatures.';

comment on column public.verifications.transaction_signature is
  'Optional confirmed Devnet signature. Account-scan indexing cannot recover historical signatures.';
