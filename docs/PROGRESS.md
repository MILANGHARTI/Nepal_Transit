# Progress

## Foreground live location — 2026-07-24

Status: Modules 0–17 implemented; final repository and external verification
results are recorded in the completion report.

- Created `feature/foreground-live-location` from the reviewed map-first Native
  Route branch while preserving the user's existing API/logger work.
- Established the controlling boundary: live location is temporary user
  context, never route data, verification data, or blockchain data.
- Replaced the blanket GPS prohibition with narrow permission for opt-in
  one-shot location, explicit foreground Explore guidance, and an editable
  one-shot Contribute origin.
- Documented the current map, routing, ranking, Explore, and Contribute
  extension points in `docs/LIVE_LOCATION_IMPLEMENTATION.md`.
- Baseline typechecks, 117 tests, production build, and 13 browser smoke checks
  pass. Repository-wide formatting and lint retain documented pre-existing
  failures in unrelated files.
- Module 1 added browser-independent location types, strict Zod coordinate and
  reading validation, Haversine/proximity/movement helpers, human-readable
  distance formatting, stable error codes, and a boolean-only preference codec.
  Focused formatting, lint, strict typecheck, and 7 unit tests pass.
- Module 2 isolated Geolocation and Permissions API access in SSR-safe browser
  services. One-shot and guidance options, stable private error mapping,
  unsupported/insecure handling, permission fallback, idempotent watch cleanup,
  and stale-callback protection are covered by 12 focused service tests; all 19
  location tests pass with formatting, lint, and strict typecheck.
- Module 3 added a reactive remembered-choice hook that persists only
  `"true"`/`"false"` under `mgm.location.enabled.v1`, distinguishes disable from
  forget, fails closed on unexpected values/storage failures, and keeps
  permission state and coordinates out of storage. All 22 location tests pass.
- Module 4 separated deduplicated one-shot acquisition from explicitly started
  foreground watching. Cleanup invalidates stale requests/callbacks, stop and
  unmount clear watchers, and the pure live reducer retains only latest,
  previous, and three bounded confidence samples. All 29 location tests pass
  with focused formatting, lint, and strict typecheck.
- Module 5 added a separate `MapCurrentLocation` input, distinct accessible
  “You are here” marker, accuracy text, Recenter/follow controls, low-accuracy
  styling, and manual-pan follow cancellation. A focused MapLibre lifecycle test
  proves GPS rerenders move the dedicated marker without reconstructing the map
  or community-route markers; all 8 map tests pass.
- Module 6 added Explore's first-use explanation, action-gated one-shot request,
  current-location origin, accuracy/retry feedback, manual-origin replacement,
  Stop and Forget controls, safe remembered-granted auto-acquisition, denial
  recovery, and current-location map wiring. A `prompt` state never causes an
  automatic browser request; 37 focused Explore/location tests pass.
- Module 7 added a one-shot-only Native Route origin shortcut with accuracy
  feedback, editable/renameable origin behavior, a public-origin privacy
  warning, and an additional review acknowledgment while the raw location
  remains unchanged. No watch or wallet signature is used for selection; all 38
  focused builder/location tests pass.
- Module 8 added ephemeral Haversine distance from the selected origin to each
  route start, bounded proximity scoring, “Nearby start” context, and
  human-readable route-card distance. Destination relevance and the existing
  verification-first trust weight remain dominant; a focused test proves a
  nearby popular pending route cannot outrank a farther verified route on
  proximity alone.
- Module 9 reused the existing road-routing abstraction for a separate
  current-position-to-route-start request. A dashed blue `access-leg` overlay,
  provider steps/distance/duration, honest line-free unavailable fallback,
  straight-line distance, and routing-provider privacy disclosure are separate
  from the unchanged community-route overlay. All 22 focused map, Explore, and
  routing tests pass.
- Module 10 added a pure foreground-guidance state machine and a focused browser
  hook that starts `watchPosition` only from “Start guidance,” stops it from
  explicit Stop/Pause and unmount cleanup, and exposes a text phase/next-point
  summary independent of the map. Explore Stop, Forget, manual-origin, and clear
  actions also stop guidance. All 43 focused navigation, Explore, and location
  tests pass.
- Module 11 added a pure live-routing gate: marker updates remain immediate, but
  temporary access/rejoin requests refresh only after at least 35 metres and 15
  seconds, a selected-route change, or explicit “Update temporary path.”
  Existing routing debounce, abort, stale-response identity, previous-valid-path
  retention, and bounded cache remain authoritative. All 21 focused navigation,
  Explore, and routing tests pass.
- Module 12 added pure ordered-point progress with a 35 m base threshold,
  accuracy-aware reach distance, rejection of readings worse than 120 m, and a
  strict maximum of one point advancement per captured reading. Guidance now
  reports distance and contributor notes for the next important point, changes
  from route-start to community-route phase, and stops the watcher at
  destination completion. All 45 focused navigation, Explore, and Native Route
  tests pass.
- Module 13 added dependency-free nearest-polyline distance, accuracy-aware
  off-route samples, three-consecutive-sample confidence, future rejoin-target
  selection, and the required three user choices. Rejoin uses a separate purple
  dashed `rejoin-leg`; alternative search preserves current origin/destination;
  continue-without-guidance stops instructions/watch while the route remains
  visible. Focused navigation, map, and Explore tests cover noise, poor
  accuracy, confidence, all actions, and rejoin styling.
- Module 14 completed the location data-flow audit and added a reusable privacy
  panel plus source-level regression tests. The only browser storage writer is
  boolean-only; Explore/navigation location paths contain no cookies,
  sessionStorage, IndexedDB, coordinate URLs, analytics/logging, Supabase, or
  Solana calls. The routing-provider disclosure is visible beside foreground
  controls; 42 focused privacy, location, and Explore tests pass.
- Module 15 added a 44 px current-location map target, 44 px location controls,
  loading announcements, and keyboard-collapsible ordered directions. Rendered
  Explore and Contribute checks at 375, 768, 1024, and 1440 px found no
  horizontal overflow, out-of-viewport builder/control bounds, or browser
  console errors; privacy text and collapsible guidance were present at every
  width. Real permission/GPS behavior was not exercised.
- Module 16 closed remembered-permission coverage: `granted` auto-acquires once,
  while `prompt`, `denied`, and unavailable Permissions API states never
  surprise-request. Remembered denial immediately shows recovery instructions
  and hides the request-loop action. The complete automated suite now passes 39
  files and 179 tests without real geolocation or routing-provider calls.
- Module 17 updated the README, roadmap, architecture, security, testing, demo,
  product requirements, historical routing notes, progress record, and the
  implementation guide. Current documentation now consistently distinguishes
  opt-in temporary foreground location from prohibited background tracking,
  persistence, verification use, and blockchain use. No new environment
  variable is required.

## Map-first Native Route guidance — 2026-07-23

Status: Modules 0–14 complete with local automated and responsive-browser
verification. Hosted services, browser-wallet transactions, live Devnet
deployment, and public deployment remain environment-dependent.

- Created `feature/map-first-native-route-guidance` from the reviewed
  `feature/live-road-routing` state without discarding or including the user's
  pre-existing logger/API work.
- Recorded the controlling product invariant: contributors choose and refine
  important points; MGM only calculates road-following geometry between those
  ordered points.
- Confirmed the current separation between contributor points and road
  geometry, fixture-only arbitrary-route limitation, 1,050-line builder,
  route-level-only comments, and payload-version-1 boundary.
- Baseline app typechecks, 97 tests, production build, and 13 production-server
  checks pass. Existing formatting and wallet hydration lint issues remain
  documented. Cargo check stalled without compiler output, so Anchor baseline
  checks are not claimed.
- Full evidence and external limitations are in
  `docs/MAP_FIRST_NATIVE_ROUTE.md`.
- Split the Native Route builder without changing its five-step behavior:
  shared point/endpoint/slug rules, the location step, travel-mode step,
  details step, and ordered waypoint editor now have focused modules under
  `components/native-routes/builder`. The targeted builder tests, app
  typecheck, and focused lint run pass.
- Made Step 1 map-first with one shared MapLibre selector and explicit
  origin/destination modes, confirm/cancel controls, draggable endpoint
  markers, editable labels, clear actions, and an accessible text summary.
  Search remains available and manual coordinates are now an advanced
  fallback. Origin and destination use distinct O/D labels and green/crimson
  marker colors, and identical endpoint coordinates are rejected before Step 2. Twelve targeted builder/map tests, app typecheck, and focused lint pass.
- Added a provider-neutral server routing boundary with an OSRM-compatible
  adapter, validated request/response schemas, ordered intermediate points,
  normalized legs and directions, in-memory request caching, 450 ms debounce,
  request cancellation, and stale-response protection. Approved fixtures
  remain deterministic fallbacks. Provider failures keep markers visible and
  never create a straight-line path. Dynamic routing is configured only with
  server-side `ROUTING_PROVIDER` and `OSRM_BASE_URL` values; automated tests
  use mocked responses and make no external routing calls. Twelve focused
  routing tests, app typecheck, and focused lint pass.
- Clarified the combined editor around the controlling interaction: locals add
  only important guidance points on their preferred roads, and MGM follows
  roads between them. The editor retains add, drag-end recalculation, remove,
  reorder, rename, behavior, undo, clear, and reset controls while showing
  selected/maximum point counts, distance, duration, routing provenance,
  directions, and warnings. Eight targeted builder/map tests, app typecheck,
  and focused lint pass.
- Added optional, 300-character contributor guidance to every ordered point,
  including origin and destination. Guidance whitespace is normalized, empty
  values become `null`, and markup/script content is rejected. The review,
  route-detail, and verification views associate each note with its point and
  behavior. Version-1 canonical hashing still deliberately excludes the new
  field and its existing hash vector remains unchanged. Twenty focused
  schema/builder/verification/hash tests, app typecheck, and focused lint pass.
- Added Native Route payload version 2 across application validation,
  deterministic canonical hashing, SDK instruction encoding/account decoding,
  the Anchor program, and migration `0007_native_route_payload_v2.sql`.
  Version 1 retains its exact published hash vector and rejects point guidance;
  version 2 commits stable `guidanceNote` values while excluding calculated
  geometry and comments. Forty focused TypeScript tests, app/SDK typechecks,
  and 20 Rust tests pass. `cargo check` still exhibits the baseline silent
  stall after TypeScript verification, so it is not claimed as passing.
- Added migration `0008_map_first_native_route_guidance.sql` with stable
  `point_key` backfill/not-null/route uniqueness, safe optional
  `guidance_note`, and no provider geometry storage. Trusted publication now
  indexes the contributor point ID and guidance alongside order, behavior,
  coordinates, and endpoint Place IDs. Repository conversion uses point keys
  rather than database row UUIDs; legacy rows load with null guidance and v2
  guidance round-trips. The seed remains idempotent with stable fixture point
  keys. Fourteen focused schema/migration/repository tests, app typecheck, and
  focused lint pass.
- Added route-level and waypoint-level comments with an optional signed
  `targetPointId`, stable point labels in the composer, target-aware filtering,
  and visible target badges. Local demo rules reject cross-route targets, and
  migration `0009_native_route_waypoint_comments.sql` enforces the same rule
  with a composite database foreign key. Existing null-target comments remain
  route-wide; delete/report/like/dislike/change/remove behavior is unchanged,
  and signature tests prove target tampering fails. Fourteen focused
  comment/demo/migration/signature tests and app typecheck pass.
- Confirmed tab-local publication flows directly into Explore as a pending
  community suggestion with zero initial confirmations/challenges. Cards retain
  trust, discussion, freshness, duration, cost, mode, demo, and verification
  labels; card/map selection now fits bounds to the selected route rather than
  every overlay. Native Route details present an ordered local guide with
  explicit origin, guidance-point, and destination roles plus contributor
  notes. Thirteen focused Explore/map/comment tests, app typecheck, and focused
  lint pass.
- Added a focused verification preview that recalculates honest road guidance
  when configured and otherwise shows points without a fake line. Verifiers
  can read the payload version, proposal status, travel mode, origin,
  destination, ordered point behavior/guidance, route-wide description, local
  tip, estimated time/cost, routed distance/duration when available, submitter
  reputation, and prior votes without relying on the map. Verification remains
  one route-level on-chain choice. Twenty-three focused UI/domain/SDK tests, app
  typecheck, and focused lint pass.
- Strengthened verification-first search tests and made exact origin plus
  destination matches the highest ranking signal even when a broader corridor
  is verified. Verified routes still outrank highly popular pending routes for
  equivalent matches; recent independent confirmation helps, challenges lower
  trust, and selected sorting/filtering remains intact. A waypoint-comment like
  changes discussion usefulness only and cannot change pending status or vote
  counts. Sixteen focused ranking/demo/Explore tests, app typecheck, and focused
  lint pass.
- Memoized the map boundary and stabilized routing/map inputs so waypoint
  guidance keystrokes no longer enter edit history, recalculate roads, or
  rebuild MapLibre. Coordinate/behavior/order changes still debounce, abort
  stale requests, preserve the previous valid path while loading, and replace
  geometry only after success. Existing dynamic map imports, drag-end routing,
  stable point keys, wallet-aware reaction loading, and duplicate-action
  guards remain intact. Sixteen focused builder/routing/comment tests, app
  typecheck, and focused lint pass; viewport checks are part of final browser
  verification.
- Expanded the release documentation around the permanent product rule,
  map-first endpoint and point editing, dynamic-routing configuration and
  failure behavior, payload v1/v2 compatibility, stable persistence keys,
  route-wide versus point-targeted discussion, verification-first ranking,
  on-chain/off-chain boundaries, demo/live distinctions, and operational
  limitations.
- Final release evidence: clean install completed with the documented legacy
  peer warnings and 51 audit findings; app, SDK, and indexer typechecks pass; 26
  test files and 117 tests pass; the production build and all 13
  production-server checks pass. Rustfmt, Cargo check, Clippy, 20 Rust tests,
  Anchor SBF/IDL build, and the temporary-validator integration pass. The
  formatter and ESLint still report only the exact four formatting files and
  wallet hydration rule recorded at baseline, including preserved user work
  outside this feature.
- Responsive browser checks covered Explore, the Native Route builder, Verify,
  About, and a Native Route detail at 375, 768, 1024, and 1440 CSS pixels:
  every page had zero horizontal overflow and zero clipped visible controls.
  The map-first editor rendered a 382-pixel map with explicit origin and
  destination modes plus confirm/cancel behavior. The detail map rendered at
  384 pixels with its ordered text guide and honest no-line state. No runtime
  console errors appeared; only the existing WalletConnect dependency warning
  appeared in development.

## Step-by-step Solana Wallet Integration — 2026-07-22

Status: Phantom wallet connection, Devnet balance fetcher, and SOL transfer UI complete and verified.

- Verified and updated `SolanaWalletProviderWeb` in `components/wallet/wallet-provider.web.tsx` to explicitly instantiate `PhantomWalletAdapter` from `@solana/wallet-adapter-wallets`.
- Updated `app/page.tsx` with a fully interactive `SolanaWalletCard`:
  - Added `WalletMultiButton` from `@solana/wallet-adapter-react-ui` with real-time connected/not-connected badge indicators.
  - Displayed full and shortened (`8Kd...4Lm`) public keys.
  - Implemented balance fetching via `useConnection()` with loading states, error handling, and refresh actions.
  - Added a Devnet SOL transfer form with address validation (`new PublicKey(...)`), positive amount checks, and transaction confirmation feedback.
- Documented architectural recommendations for future payments (`lib/solana/payments.ts`) and wallet authentication (`lib/auth/wallet.ts`).
- Created plain-language engineering handbook `FORmilangharti.md`.

## Public GitHub and Vercel release — 2026-07-21

Status: public repository and production website live; automated production delivery configured.

- Published the audited project to `https://github.com/MILANGHARTI/Nepal_Transit` with `main` as the default branch.
- Added a professional README with architecture, verified Devnet references, quality gates, real production-build screenshots, security boundaries, and a three-minute demo link.
- Added repository description, homepage, focused topics, contribution guidance, pull-request safety checks, Dependabot, and separate website/Anchor CI jobs.
- Created and configured the Vercel project `mgm01/nepal-transit` with the Next.js framework preset and public Devnet environment values.
- Deployed the production application to `https://nepal-transit.vercel.app` and confirmed an HTTP 200 response.
- Added a post-CI production workflow so a successful `main` CI run deploys the verified commit to the existing Vercel project. Vercel credentials and project identifiers are stored as encrypted GitHub Actions secrets, not in the repository.
- Added `.vercelignore` so local Anchor validator sockets, build artifacts, environment files, logs, and keypair-shaped files cannot enter a CLI deployment bundle.
- The native Vercel GitHub App could not connect because the active Vercel account does not have the repository owner's GitHub login linked. The protected GitHub Actions deployment workflow provides automatic production delivery without weakening repository or account access.

## Free map and Devnet deployment — 2026-07-21

Status: free map migration, Devnet deployment, protocol initialization, and three-route registration verified.

- Replaced the optional paid Google Maps/Places/Routes runtime with MapLibre and OpenFreeMap's keyless Liberty vector style.
- Removed Google SDK/type dependencies and billable map environment variables.
- Kept MGM route markers separate from validated stored OpenStreetMap/OSRM road paths; no straight-line navigation is fabricated.
- Added a local neutral-style fallback when the remote vector style cannot load.
- Created dedicated deployer and program keypairs outside the repository with owner-only permissions and synchronized the public program ID `5AXn9TTKMhbtwAMGqLDqWYeQKsqvCynY3CCpL3cVVzPg` in Anchor, Rust, and the SDK.
- No keypair, seed phrase, private key, or paid map credential is stored in the repository.
- Deployed executable program `5AXn9TTKMhbtwAMGqLDqWYeQKsqvCynY3CCpL3cVVzPg` at slot `477774667`; the deployment transaction finalized successfully.
- Initialized protocol PDA `C7d46r38hEgh6LiVSxGHbyQDLfquh1jTQYGHeu4oquyc` with 3 verifiers, weight 30, a 7-day lifetime, and unpaused state.
- Registered and decoded exactly three canonical route PDAs, then reran the initializer without sending another transaction to prove idempotency.
- The dedicated deployer retains `2.00923824 SOL`; no unrelated transfer or test flow used the remaining balance.

## Release audit — 2026-07-16

Status: implementation and automated verification complete; external Devnet/Supabase deployment evidence remains operator-dependent.

Completed:

- website-only Next.js route browsing and three demonstration route details
- browser-wallet claim, verification, finalization, and profile interfaces
- Anchor rules, account constraints, SDK, confirmed transaction handling, and local-validator harness
- Supabase migrations, seed, read-only RLS model, and trusted account indexer
- canonical route hash contract across fixtures, database, client, program PDAs, and indexer
- safe decimal handling for u64 profile counters
- UI error boundary, MapLibre fallback, metadata/favicon/social image
- rendered frontend tests and production-server happy-path test
- security, database, testing, deployment, demo, and final-audit documentation

External release steps:

- apply migrations to a real Supabase project and verify RLS/idempotency
- run the live multi-wallet Devnet smoke test
- configure a Git remote and push `release/mvp-audit`

The inactive Expo/reward prototype remains excluded and is not part of the release. It was preserved because the newly initialized repository has no history proving safe deletion.

## Google Maps and Native Routes — 2026-07-20 (superseded map provider)

Status: feature implementation and local automated verification complete; real Google credentials, a browser-wallet extension, live Devnet deployment, hosted Supabase, and a public deployment remain external checks.

Completed:

- provider-neutral route maps with optional Google Maps, Places API (New), Advanced Markers, explicit loading/error/configuration states, and MapLibre/OpenStreetMap fallback
- trust-ranked Explore page with location selectors, travel-mode filters, all requested sorts, synchronized cards/map, ordered text points, and honest no-result contribution link
- Zod-validated five-step Native Route builder with manual locations, maximum 25 ordered points, map add/drag hooks, reorder/remove/undo/clear, travel details, review, and one final publication action
- canonical version-1 Native Route hashing and two visibly labeled local fixture proposals
- dedicated Anchor proposal/verification/finalization accounts and instructions, SDK encoders/decoders/PDAs, confirmed Devnet browser actions, and trusted indexer support
- migration `0005_native_routes.sql` with RLS, public read-only tables, constraints, immutable hashes, reaction/report/comment triggers, cooldowns, replay nonces, and idempotent seed rows
- wallet-signed hosted comments, likes/dislikes/change/remove, delete-own, report, optimistic rollback, and collapsed moderation display
- 20 Vitest files / 83 tests, 20 Rust tests, production build, and expanded temporary-validator integration flow passing locally
- About, setup, architecture, database, blockchain, security, testing, demo, roadmap, and implementation-report updates

Preserved boundaries:

- existing route-change claims and their on-chain behavior remain intact
- browsing and fallback maps work without a wallet, Google, or Supabase credentials
- geometry, detailed places, comments, reactions, and personal travel history remain off-chain
- demo mode is unsigned, free, tab-local, and visibly labeled
- no token, reward, MGM fee, mainnet, live GPS, native app, or Google-generated navigation storage was added

## Road-following guidance — 2026-07-20 (superseded live provider)

Status: ready for local demonstration with limitations. The attributed Satdobato fallback and all automated checks are local; valid Google credentials, a verified destination Place ID, hosted infrastructure, and public deployment remain external.

Completed:

- fixed the shared marker/path data-model error so no provider can turn sparse stops into a navigation line
- current Google Maps JavaScript Routes Library adapter using `Route.computeRoutes()` with a minimal field mask and no deprecated directions/marker implementation
- independent Maps and Routes feature flags, 500 ms debounce, stale-response protection, no infinite retries, and explicit unavailable/error states
- primary Satdobato → King's College Nepal demo through Gwarko, Koteshwor, New Baneshwor, and Bijuli Bazar with an 18-point OpenStreetMap/OSRM road path, ODbL attribution, distance/time, warnings, and ordered text guidance
- walking, bicycle, car, and clearly labeled Nepal motorbike driving-road approximation behavior
- Native Route editor maximum of 10 intermediates with pass-through/stop type, coordinates, drag hook, remove, reorder, undo, clear, reset, path preview, and accessible directions
- migration `0006_road_routing.sql`, waypoint behavior in canonical hashing, updated idempotent seed, and unchanged Solana geometry boundary
- 23 Vitest files / 96 tests passing before the final release command matrix
- implementation, setup, architecture, database, security, testing, demo, roadmap, and progress documentation updated

Limitations preserved honestly:

- no live location or follow mode was added because active `AGENTS.md` scope excludes live/background GPS
- the King's College public listing/address was checked, but no valid current Google Places API ID was available without project credentials; the fixture stores `null` rather than an invented ID
- valid Google Maps/Places/Routes runtime calls were not manually tested
- the two older transit fixtures and generic Native Routes keep their cards/markers/text but draw no line unless a routing provider returns a real road path
