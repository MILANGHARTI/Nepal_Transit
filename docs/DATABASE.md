# Database and indexer

Supabase is the searchable public read model. It is not the authority for finalized chain state; the Devnet program remains authoritative when chain mode is enabled.

## Migrations

Apply these files in order:

1. `0001_mgm_mvp.sql` — core route, claim, verification, and profile tables with public read-only RLS.
2. `0002_route_details.sql` — route service fields and indexes.
3. `0003_chain_index_sync.sql` — source slots and chain observation timestamps.
4. `0004_release_integrity.sql` — canonical hash/address/signature checks, nonnegative/range constraints, partial signature uniqueness, and removal of the obsolete reward column.
5. `0005_native_routes.sql` — Native Routes, ordered waypoints, indexed proposal verifications, comments, reactions, reports, replay nonces, constraints, triggers, indexes, and read-only public RLS.
6. `0006_road_routing.sql` — pass-through/stop waypoint intent and the maximum-10-intermediate/12-total point constraint.
7. `0007_native_route_payload_v2.sql` — permits canonical Native Route payload version 2 while retaining version 1.
8. `0008_map_first_native_route_guidance.sql` — stable route-scoped point keys and optional safe point guidance, with no calculated provider geometry.
9. `0009_native_route_waypoint_comments.sql` — optional point-targeted comments with a same-route composite foreign key.

Then apply `supabase/seed.sql`. It deletes and recreates only rows marked as demonstration data and always produces exactly these audited transit routes:

- Ratnapark to Koteshwor
- Lagankhel to Ratnapark
- Satdobato to King's College Nepal

The seed also recreates two visibly labeled Native Route proposal fixtures and their ordered points/comments with fixed UUIDs. Running the seed repeatedly is idempotent for all demo rows.

## Native Route tables

| Table                            | Purpose                                                                                  |
| -------------------------------- | ---------------------------------------------------------------------------------------- |
| `native_routes`                  | Searchable versioned route payload metadata plus trusted indexed chain state.            |
| `native_route_waypoints`         | Maximum 12 ordered points with stable keys, routing intent, and optional local guidance. |
| `native_route_verifications`     | Confirmed proposal-verification accounts indexed from Devnet.                            |
| `native_route_comments`          | Pseudonymous route-wide or point-targeted, maximum-300-character comments and counts.    |
| `native_route_comment_reactions` | One like/dislike per comment and wallet.                                                 |
| `native_route_reports`           | One moderation report per comment and wallet.                                            |
| `native_route_action_nonces`     | One-use replay protection for wallet-signed mutations.                                   |

Database constraints bound modes, statuses, coordinates, pass-through/stop
intent, duration/cost, text sizes, safe guidance, base58
addresses/signatures, hashes, reputation, and nonnegative counters. Stable point
keys are unique per route, and point-targeted comments use a composite foreign
key so they cannot reference another route. The payload version, hash,
submitter identity, demonstration/live classification, proposal address, and
original publication signature are immutable after insert. One live row and
one explicitly labeled demo row may share a payload hash, so a fixture can
never block or be converted into a real proposal. Non-demo verified/rejected
rows require confirmed chain indexing metadata. Triggers enforce waypoint
count, comment cooldown, no self-like, reaction/report totals, route community
totals, and soft-delete comment/like counts. Dense provider paths and turn
instructions are not persisted in these tables.

## Access model

Anonymous and authenticated browser roles receive `SELECT` only on public routes, waypoints, indexed verifications, and non-hidden comment columns. Comments hidden by the report threshold are rejected by RLS; request nonces, individual reactions, reports, and moderation state are not public. No browser insert/update/delete policy exists. The public app uses only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

The confirmed-account indexer and Next.js signed-action route handlers use `SUPABASE_SERVICE_ROLE_KEY` only in trusted server environments. That key bypasses RLS and must never be prefixed with `NEXT_PUBLIC_`, committed, logged, or sent to the browser. Comments and reactions are authorized by verified wallet messages, not by a client-controlled wallet string.

## Index synchronization

`npm run index:devnet` performs a confirmed `getProgramAccounts` scan after verifying the Devnet genesis hash and executable program account. It validates route/proposal hash-address relationships, decodes claim and Native Route accounts, preserves u64 counters as decimal strings, bounds timestamps, and upserts by canonical chain identity. Native Route accepted/rejected status, vote counts, contributor reputation, source slot, and chain observation time come only from this trusted path or the equally validated confirmed-publication server handler.

Account scans cannot recover historical transaction signatures. Signature columns are therefore nullable and unique when present. Populate signatures only from a separate confirmed transaction/event ingestion path; never invent them from account state.

The UI rejects unsafe JavaScript integer conversions. If Supabase returns a counter outside `Number.MAX_SAFE_INTEGER` as a JSON number, the repository treats the response as invalid and falls back to labeled fixtures instead of displaying a rounded value.

## Operational checks

- Apply migrations to a disposable or staging Supabase project before production.
- Run the seed twice and confirm the result remains exactly three demo routes.
- Run the indexer twice at the same confirmed state and confirm upserts are idempotent.
- Confirm public roles cannot insert, update, or delete.
- Confirm duplicate comment reactions/reports and replayed nonces fail, self-like fails, and the comment cooldown triggers.
- Confirm a browser cannot alter route hash, status, counts, source slot, or transaction signature.
- Rotate the service-role key immediately if it is ever exposed.
