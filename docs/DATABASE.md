# Database and indexer

Supabase is the searchable public read model. It is not the authority for finalized chain state; the Devnet program remains authoritative when chain mode is enabled.

## Migrations

Apply these files in order:

1. `0001_mgm_mvp.sql` — core route, claim, verification, and profile tables with public read-only RLS.
2. `0002_route_details.sql` — route service fields and indexes.
3. `0003_chain_index_sync.sql` — source slots and chain observation timestamps.
4. `0004_release_integrity.sql` — canonical hash/address/signature checks, nonnegative/range constraints, partial signature uniqueness, and removal of the obsolete reward column.

Then apply `supabase/seed.sql`. It deletes and recreates only rows marked as demonstration routes/stops and always produces exactly these routes:

- Ratnapark to Koteshwor
- Lagankhel to Ratnapark
- Kalanki to New Baneshwor

## Access model

Anonymous and authenticated browser roles receive `SELECT` only. No browser write policy exists. The public app uses only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

The confirmed-account indexer uses `SUPABASE_SERVICE_ROLE_KEY` in a trusted operator environment. That key bypasses RLS and must never be prefixed with `NEXT_PUBLIC_`, committed, logged, or sent to the browser.

## Index synchronization

`npm run index:devnet` performs a confirmed `getProgramAccounts` scan after verifying the Devnet genesis hash and executable program account. It validates route hash/address relationships, decodes known account discriminators, preserves u64 counters as decimal strings, bounds timestamps, and upserts by canonical chain identity.

Account scans cannot recover historical transaction signatures. Signature columns are therefore nullable and unique when present. Populate signatures only from a separate confirmed transaction/event ingestion path; never invent them from account state.

The UI rejects unsafe JavaScript integer conversions. If Supabase returns a counter outside `Number.MAX_SAFE_INTEGER` as a JSON number, the repository treats the response as invalid and falls back to labeled fixtures instead of displaying a rounded value.

## Operational checks

- Apply migrations to a disposable or staging Supabase project before production.
- Run the seed twice and confirm the result remains exactly three demo routes.
- Run the indexer twice at the same confirmed state and confirm upserts are idempotent.
- Confirm public roles cannot insert, update, or delete.
- Rotate the service-role key immediately if it is ever exposed.
