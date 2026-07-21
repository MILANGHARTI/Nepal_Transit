# Native Routes implementation

## Status

Implementation branch: `feature/google-maps-native-routes`

Audited baseline: `release/mvp-audit`

This document records the inspected baseline, implementation decisions, verification evidence, external limitations, and final release recommendation for the Google Maps and Native Routes expansion. It must not be used to imply that Google, a transport authority, or Solana has verified off-chain route content.

## Baseline inventory — 2026-07-20

### Release protection

- The audited branch was `release/mvp-audit`.
- Starting `next dev` had changed only the generated `next-env.d.ts` route-type import. The development server was stopped and that generated line was restored before branching.
- The tree was confirmed clean before creating `feature/google-maps-native-routes`.
- No Git remote is configured.
- No source file was changed before the feature branch was confirmed.

### Website and route data

- The active application is a strict TypeScript Next.js App Router website.
- Public browsing works without a wallet.
- `features/routes/schema.ts` validates the existing route, ordered stop, geometry, and search data.
- `features/routes/fixtures.ts` contains exactly three visibly labeled demonstration routes.
- `features/routes/repository.ts` reads public Supabase route/stop rows when publishable configuration is valid and otherwise returns validated local fixtures.
- `features/routes/search.ts` normalizes origin/destination text, matches ordered stops, and rejects reversed journeys.
- `/explore` is server rendered and uses plain origin/destination text inputs. It filters routes but does not yet rank, sort, select, or synchronize route cards with the map.
- `/routes/[routeId]` shows one route, its ordered stops, service data, and public indexed/demo claim history.

### Existing map

- `components/maps/route-map.web.tsx` is the single MapLibre client implementation.
- It creates in-memory GeoJSON line sources, origin/intermediate/destination numbered markers, bounds fitting, navigation controls, and an accessible in-container failure message.
- The current MapLibre style has a neutral background and route overlays but no street tile source.
- Provider choice and map behavior are not abstracted from the route data model.
- Browser-only map code already follows the repository `.web.tsx` rule.

### Contribution, verification, reputation, and demo mode

- `/contribute` hosts the existing six-type claim form and preserves a review-before-signing step.
- Claim input is Zod validated outside the component in `features/claims/schema.ts`.
- Canonical claim payloads and SHA-256 helpers are in `lib/hashing/claim.ts`.
- `/verify` displays pending claim cards with confirm, challenge, and threshold-gated finalization actions.
- `components/providers/demo-protocol-provider.web.tsx` owns tab-local, in-memory claim state. Demo actions create no signature and never write Supabase.
- Live claim actions verify Devnet, executable program/configured accounts, wallet balance, preflight, and confirmed status.
- Contributor profiles begin at reputation 100 and are indexed/read pseudonymously.

### Solana protocol and SDK

- The Anchor program currently exposes seven instructions: protocol initialization/pause, profile initialization, route registration, claim creation, claim verification, and claim finalization.
- Existing claims are deliberately typed fare/status/stop/delay/crowd/road updates. They are not suitable substitutes for a Native Route proposal.
- Claim, route, protocol, profile, and verification relationships are constrained through deterministic PDAs and account constraints.
- The program rejects self-verification, duplicate verification, expired/finalized verification, early finalization, repeated finalization, mismatched accounts, and paused writes.
- Finalization requires at least three independent verifiers plus the configured total-weight threshold.
- Checked arithmetic and reputation bounds of 1–1,000 are covered by Rust tests.
- `packages/mgm-sdk` is the sole active location for PDA derivation, binary instruction encoding, account decoding, normalized errors, confirmed Devnet sends, and Explorer links.
- Route geometry, notes, and personal travel history are already off-chain.

### Supabase and indexing

- Migrations `0001`–`0004` define route, stop, claim, verification, and contributor-profile read models with constraints and public read-only RLS.
- Browser roles currently receive `SELECT` only. Confirmed chain accounts are written by the server-only service-role indexer.
- The current schema does not contain Native Routes, waypoints, route verifications, comments, reactions, or reports.
- `scripts/sync-devnet-index.ts` validates Devnet, decodes known program accounts, preserves 64-bit values, and idempotently upserts by canonical chain identity.
- Hosted Supabase migrations/RLS/indexing were not verified in the audited baseline because no disposable project or credentials were configured.

### Tests and release tooling

- Vitest covers active route, component, claim, demo-protocol, hashing, SDK, transaction, and reputation behavior.
- Rust unit tests cover the program rules and maximum claim serialization.
- The Anchor integration harness deploys to a temporary local validator with a temporary payer keypair.
- `scripts/verify-web-app.mjs` performs production HTTP smoke checks for every current page, route search, detail navigation, and 404 behavior.
- The inactive `apps/client`, `packages/shared-types`, and `tests/domain.test.ts` prototype is excluded from the active build and is not part of this expansion.

## Product and trust boundaries

- MGM remains website only and Solana Devnet only.
- Browsing, local fixtures, and a fallback map must work with no wallet, Google key, or Supabase credentials.
- Google may provide a street background and place search when explicitly configured. Google does not verify MGM Native Routes.
- Contributor-selected ordered points are the Native Route source. They remain off-chain and are displayed as a community route, not Google navigation.
- Solana stores the immutable canonical route hash, proposal status, verification decisions, and reputation effects only.
- Comments, reactions, reports, detailed places, waypoints, and geometry stay off-chain.
- Likes and dislikes never directly change on-chain reputation or verified status.
- Demo publication/verification is unsigned, tab-local, free, and visibly labeled.
- Adding, moving, deleting, or reordering waypoints never requests a signature or fee.

## Implemented architecture

### Map providers

`RouteMap` is a provider-neutral client boundary. It dynamically selects the optional Google implementation only when explicitly enabled and a browser key is configured, then falls back to the MapLibre implementation and finally to accessible textual route information. Provider failures do not crash route pages or leave an unexplained blank container.

### Native Route domain

Shared Zod schemas, canonical payload hashing, local fixtures, ranking, comments/reactions rules, and demo-state transitions live under `features/native-routes`. Browser wallet and map interactions remain in `.web.tsx` modules. All on-chain Native Route PDA and instruction logic remains in `packages/mgm-sdk`.

### Storage boundaries

The off-chain Native Route payload uses a versioned canonical JSON representation with ordered `[longitude, latitude]` points. Only its SHA-256 digest and bounded trust metadata is proposed to Solana. Google map tiles and route responses are not persisted.

## Baseline command results

The required commands are run before implementation. Results and unavailable external dependencies are recorded here as they complete.

| Command                            | Result                        | Notes                                                                                                                                                                                                 |
| ---------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm ci`                           | Passed                        | First sandboxed attempt could not write npm logs; first approved network attempt reset while fetching a locked package; the identical retry installed 930 packages and reported zero vulnerabilities. |
| `npm run format:check`             | Passed                        | The initial run identified only this newly created implementation log; it was formatted with Prettier and the repeat passed.                                                                          |
| `npm run lint`                     | Passed                        | No warnings or errors.                                                                                                                                                                                |
| `npm run typecheck`                | Passed                        | Strict application TypeScript passed.                                                                                                                                                                 |
| `npm run sdk:typecheck`            | Passed                        | Strict SDK TypeScript passed.                                                                                                                                                                         |
| `npm run indexer:typecheck`        | Passed                        | Strict indexer TypeScript passed.                                                                                                                                                                     |
| `npm test`                         | Passed                        | 9 files and 42 tests passed.                                                                                                                                                                          |
| `npm run build`                    | Passed                        | Next.js production compilation, type checking, and static generation passed.                                                                                                                          |
| `npm run test:e2e`                 | Passed                        | The sandboxed attempt could not bind port 43117; with narrow localhost permission, all 10 production-server checks passed.                                                                            |
| `npm run program:check`            | Passed                        | Locked Cargo workspace check passed.                                                                                                                                                                  |
| `npm run program:build`            | Passed with existing warnings | Anchor SBF/IDL build passed. Existing dual-crate/LTO and post-processing syscall warnings remain documented baseline limitations.                                                                     |
| `npm run program:test`             | Passed                        | 16 Rust tests passed.                                                                                                                                                                                 |
| `npm run program:test:integration` | Passed                        | The sandboxed attempt reported the validator port unavailable; with narrow local-validator permission, the complete temporary-validator protocol integration passed.                                  |

## Final implementation report

## Overall result

**READY FOR DEMO WITH LIMITATIONS**

The branch is ready for a clearly labeled local demonstration. The default no-key production build, MapLibre fallback, route browsing, Native Route workflow, tests, and local Solana validator flow are verified. A real restricted Google browser key, real browser wallet transaction on a deployed Devnet program, hosted Supabase project, and public deployment were not available and are not claimed as passed.

## Features completed

- **Google Maps:** optional loader, advanced numbered markers, contributor route overlays, bounds fitting, selection, editable points, disabled/missing-key/load-failure handling, and a Google-enabled production compile. Runtime use with a real key remains externally unverified.
- **Fallback map:** MapLibre with OpenStreetMap attribution, MGM route data, explicit provider status, numbered points, editable map clicks, and accessible text fallback.
- **Place autocomplete:** Places API (New) element with Kathmandu bias and selected Place ID/coordinate capture; MGM location search remains available without Google. Runtime use with a real key remains externally unverified.
- **Route overlay:** superseded by the marker/path separation in `ROAD_ROUTING_IMPLEMENTATION.md`; ordered points render as markers, and only a validated provider/stored road path can render a line.
- **Native Route builder:** five validated steps covering locations, travel mode, route editing, travel details, and explicit review.
- **Waypoints:** click/tap insertion, supported marker drag, remove, reorder, clear, undo, maximum-count validation, automatic bounds fitting, and ordered text.
- **Travel modes:** walking, bicycle, motorbike, car, bus, microbus, tempo, and mixed.
- **Verification:** Native Route proposal, independent confirm/challenge, threshold finalization, final immutability, bounded reputation, Devnet checks, and local demo state.
- **Comments:** signed hosted mutations plus tab-local demo behavior, 300-character validation, cooldown, own-delete, report, and safe text rendering.
- **Reactions:** like, dislike, change, remove, one reaction per wallet, no self-like, request deduplication, optimistic update, and rollback.
- **Ranking:** verified status and exact direction dominate; freshness, confirmations, reputation, engagement, duration, cost, and recency provide deterministic secondary sorting. Likes never replace verification.
- **Documentation:** README, architecture, database, protocol, blockchain, security, testing, deployment, demo, progress, roadmap, About page, environment example, and this implementation report were updated.

## Commands executed

| Command                                                                                                                                                      | Result               | Notes                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm ci`                                                                                                                                                     | Passed               | The sandboxed attempt could not write npm cache/log state; the approved repeat installed 933 packages, audited 934, and found 0 vulnerabilities.               |
| `npm run format:check`                                                                                                                                       | Passed               | All matched files use Prettier formatting.                                                                                                                     |
| `npm run lint`                                                                                                                                               | Passed               | ESLint completed with no errors or warnings.                                                                                                                   |
| `npm run typecheck`                                                                                                                                          | Passed               | Strict application TypeScript passed.                                                                                                                          |
| `npm run sdk:typecheck`                                                                                                                                      | Passed               | Strict MGM SDK TypeScript passed.                                                                                                                              |
| `npm run indexer:typecheck`                                                                                                                                  | Passed               | Strict Devnet indexer TypeScript passed.                                                                                                                       |
| `npm test`                                                                                                                                                   | Passed               | 20 files and 83 Vitest tests passed.                                                                                                                           |
| `npm run build`                                                                                                                                              | Passed               | Default no-key Next.js production compilation, type checking, and generation of 13 routes passed.                                                              |
| `env NEXT_PUBLIC_GOOGLE_MAPS_ENABLED=true NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=test-only-not-a-real-key NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID=DEMO_MAP_ID npm run build` | Passed               | Google-enabled configuration compiled with an obvious non-secret placeholder; this is not a real-key runtime test.                                             |
| `npm run test:e2e`                                                                                                                                           | Passed               | The sandboxed attempt could not bind its temporary port; the approved repeat passed 12 production-server checks.                                               |
| `npm run program:check`                                                                                                                                      | Passed               | Locked Cargo workspace check passed.                                                                                                                           |
| `npm run program:build`                                                                                                                                      | Passed with warnings | Anchor build passed; the existing dual-crate/LTO and SBF undefined-syscall post-processing warnings remain.                                                    |
| `npm run program:test`                                                                                                                                       | Passed               | 20 Rust tests passed.                                                                                                                                          |
| `npm run program:test:integration`                                                                                                                           | Passed               | The temporary local-validator protocol integration passed, including Native Route success and rejected-action cases.                                           |
| Browser responsive matrix and interaction pass                                                                                                               | Passed               | In-app production browser, five pages × four widths, full builder interaction, map/card synchronization, empty state, fallback, and console inspection passed. |
| Secret and local-key filename scan                                                                                                                           | Passed               | Only `.env.example` exists; the service-role match is a documented `<secret service key>` placeholder. No API key, private key, keypair, or wallet file found. |

## Manual browser verification

| Page                                             | Width | Result       | Notes                                                                                                    |
| ------------------------------------------------ | ----: | ------------ | -------------------------------------------------------------------------------------------------------- |
| `/explore`                                       |   375 | Passed       | Five ranked routes, wallet-free browsing, filters, explicit MapLibre state, and no horizontal overflow.  |
| `/explore`                                       |   768 | Passed       | Cards, controls, route map, and ordered-point text render without overflow.                              |
| `/explore`                                       |  1024 | Passed       | Native Route card selection updated the pressed card and Boudha–Patan ordered map points.                |
| `/explore`                                       |  1440 | Passed       | Desktop layout, OpenStreetMap attribution, and fallback map render correctly.                            |
| `/contribute?mode=native`                        |   375 | Passed       | Five-step builder renders without overflow; no wallet is needed while editing.                           |
| `/contribute?mode=native`                        |   768 | Passed       | Responsive builder and controls render correctly.                                                        |
| `/contribute?mode=native`                        |  1024 | Passed       | Completed all five steps; map insertion, ordered points, undo, details, review, and confirmation passed. |
| `/contribute?mode=native`                        |  1440 | Passed       | Desktop two-column contribution layout renders without overflow.                                         |
| `/verify`                                        |   375 | Passed       | Existing claims and Native proposal section remain readable without overflow.                            |
| `/verify`                                        |   768 | Passed       | Verification counts, status, and disabled finalization state render correctly.                           |
| `/verify`                                        |  1024 | Passed       | Disconnected verification action produced the required explicit wallet message.                          |
| `/verify`                                        |  1440 | Passed       | Existing and Native verification cards render correctly.                                                 |
| `/about`                                         |   375 | Passed       | Product and provider boundaries render without overflow.                                                 |
| `/about`                                         |   768 | Passed       | Responsive content passed.                                                                               |
| `/about`                                         |  1024 | Passed       | Responsive content passed.                                                                               |
| `/about`                                         |  1440 | Passed       | Desktop content passed.                                                                                  |
| `/native-routes/boudha-patan-community-microbus` |   375 | Passed       | A title overflow was found, fixed with a wrapping route heading, rebuilt, and verified at 375px.         |
| `/native-routes/boudha-patan-community-microbus` |   768 | Passed       | Map, ordered waypoints, trust, verification history, and comments render without overflow.               |
| `/native-routes/boudha-patan-community-microbus` |  1024 | Passed       | Full route, warning, off-chain comment, and reaction surfaces render correctly.                          |
| `/native-routes/boudha-patan-community-microbus` |  1440 | Passed       | Desktop detail layout passed.                                                                            |
| `/explore` with no Google key                    |  1024 | Passed       | Explicit “MapLibre fallback active” state; the route map is not a blank or unexplained box.              |
| `/explore` with a valid restricted Google key    |  1024 | Not verified | No real key was supplied; the configured build path passed, but live Google rendering is not claimed.    |

The final console inspection returned no warnings or errors. All 20 page/width combinations reported `scrollWidth <= innerWidth` and no application error.

## Solana protections

| Protection                     | Verification                                                                                                    |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| Self-verification blocked      | Verified by Rust rules tests and Anchor local-validator rejection tests.                                        |
| Duplicate verification blocked | Verified by Rust rules tests and Anchor local-validator rejection tests.                                        |
| Early finalization blocked     | Verified by Rust rules tests and Anchor local-validator rejection tests.                                        |
| Repeated finalization blocked  | Verified by Rust rules tests and Anchor local-validator rejection tests.                                        |
| Finalized route immutable      | Verified by finalized verification/finalization rejection tests.                                                |
| Expired proposal blocked       | Verified by bounded timestamp/expiry Rust rules tests.                                                          |
| Account relationships enforced | Verified by Anchor account constraints, PDA builders, SDK account-order tests, and integration rejection tests. |
| Checked arithmetic used        | Verified by implementation review and Rust boundary tests.                                                      |
| Reputation bounded             | Verified at 1–1,000 by Rust acceptance/rejection and boundary tests.                                            |

## External checks

| External dependency        | Result       | Evidence/limitation                                                                                      |
| -------------------------- | ------------ | -------------------------------------------------------------------------------------------------------- |
| Real Google API key        | Not verified | No valid restricted browser key was available.                                                           |
| Google Places autocomplete | Not verified | Implementation and compile path passed; no billable real-key runtime was tested.                         |
| Real browser wallet        | Not verified | Disconnected states were verified; no compatible browser wallet was connected during this audit.         |
| Live Devnet transaction    | Not verified | Local validator passed, but no real deployed program and confirmed browser-wallet transaction were used. |
| Hosted Supabase migration  | Not verified | No disposable hosted project or credentials were supplied.                                               |
| Hosted Supabase RLS        | Not verified | Static migration tests passed; hosted role testing was unavailable.                                      |
| Hosted indexing            | Not verified | Indexer typecheck/decoding passed; no hosted database and live Devnet program were available together.   |
| Public deployment          | Not verified | No Git remote or hosting target is configured.                                                           |

## Remaining issues

| Severity | Impact                                                                                                    | Reproduction                                                                                           | Recommended action                                                                                                           | Demo blocker                   |
| -------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Medium   | Live Google map and Places behavior could still expose key restriction, billing, or API errors.           | Configure a real restricted browser key and enable Google Maps/Places in a disposable project.         | Test `/explore`, the builder, autocomplete selection, markers, route selection, load failure, and restriction errors.        | No; blocks a live-Google claim |
| High     | Real Devnet deployment, balance checks, wallet prompts, confirmation, and Explorer links remain unproven. | Deploy the reviewed program to Devnet and publish/verify/finalize with disposable funded wallets.      | Run the documented Devnet checklist, retain signatures, confirm accounts, and verify indexing before advertising live mode.  | No; blocks a live-Devnet claim |
| High     | Hosted schema, RLS, signed comment/reaction gateways, and publication indexing remain unproven.           | Apply migration `0005` to a disposable Supabase project and exercise anon/authenticated/service roles. | Run migration, RLS, mutation, nonce replay, rollback, and idempotent indexer checks before production credentials are used.  | No; blocks a hosted-data claim |
| Medium   | The website is not publicly reachable and production environment restrictions are untested.               | Inspect Git remotes and hosting configuration; neither is present.                                     | Add the intended host, restrict environment variables by domain, run production smoke checks, and publish only after review. | No; blocks a public-demo URL   |
| Low      | Anchor emits dual-crate/LTO and undefined-syscall post-processing warnings despite passing tests.         | Run `npm run program:build`.                                                                           | Align the Anchor/Solana toolchain and crate-type guidance, then confirm the warnings against the deployment toolchain.       | No                             |

## Files changed

### Application routes and server gateways

- `.env.example`
- `app/about/page.tsx`
- `app/api/native-routes/actions/route.ts`
- `app/api/native-routes/publish/route.ts`
- `app/contribute/page.tsx`
- `app/explore/page.tsx`
- `app/globals.css`
- `app/layout.tsx`
- `app/native-routes/[slug]/page.tsx`
- `app/routes/[routeId]/page.tsx`
- `app/verify/page.tsx`

### Maps, discovery, and Native Route UI

- `components/maps/google-maps-loader.web.ts`
- `components/maps/google-route-map.web.tsx`
- `components/maps/location-selector.web.tsx`
- `components/maps/map-config.test.ts`
- `components/maps/map-config.ts`
- `components/maps/map-error-state.tsx`
- `components/maps/map-loading-state.tsx`
- `components/maps/map-types.ts`
- `components/maps/maplibre-route-map.web.tsx`
- `components/maps/route-map.test.tsx`
- `components/maps/route-map.tsx`
- `components/maps/route-map.web.tsx`
- `components/native-routes/native-route-builder.test.tsx`
- `components/native-routes/native-route-builder.web.tsx`
- `components/native-routes/native-route-comments.test.tsx`
- `components/native-routes/native-route-comments.web.tsx`
- `components/native-routes/native-route-detail.web.tsx`
- `components/native-routes/native-route-verification-board.test.tsx`
- `components/native-routes/native-route-verification-board.web.tsx`
- `components/providers/native-route-demo-provider.web.tsx`
- `components/routes/discovery-route-card.web.tsx`
- `components/routes/explore-routes.test.tsx`
- `components/routes/explore-routes.web.tsx`
- `types/google-maps.d.ts`

### Native Route domain, hashing, and server security

- `features/native-routes/chain.web.ts`
- `features/native-routes/demo-state.test.ts`
- `features/native-routes/demo-state.ts`
- `features/native-routes/fixtures.ts`
- `features/native-routes/gateway.web.ts`
- `features/native-routes/migration.test.ts`
- `features/native-routes/model.ts`
- `features/native-routes/ranking.test.ts`
- `features/native-routes/ranking.ts`
- `features/native-routes/repository.ts`
- `features/native-routes/schema.test.ts`
- `features/native-routes/schema.ts`
- `features/native-routes/signed-action.ts`
- `lib/hashing/native-route.test.ts`
- `lib/hashing/native-route.ts`
- `lib/server/supabase-admin.ts`
- `lib/server/wallet-signature.test.ts`
- `lib/server/wallet-signature.ts`

### Solana program, SDK, indexer, and database

- `packages/mgm-sdk/src/accounts.ts`
- `packages/mgm-sdk/src/constants.ts`
- `packages/mgm-sdk/src/errors.ts`
- `packages/mgm-sdk/src/instructions.ts`
- `packages/mgm-sdk/src/pdas.ts`
- `packages/mgm-sdk/src/sdk.test.ts`
- `packages/mgm-sdk/src/types.ts`
- `programs/mgm_protocol/src/errors.rs`
- `programs/mgm_protocol/src/lib.rs`
- `programs/mgm_protocol/src/rules.rs`
- `programs/mgm_protocol/src/state.rs`
- `scripts/sync-devnet-index.ts`
- `supabase/migrations/0005_native_routes.sql`
- `supabase/seed.sql`
- `tests/mgm_protocol.anchor.mjs`

### Documentation, tooling, and dependency metadata

- `README.md`
- `ROADMAP.md`
- `docs/ARCHITECTURE.md`
- `docs/BLOCKCHAIN.md`
- `docs/DATABASE.md`
- `docs/DEMO.md`
- `docs/DEPLOYMENT.md`
- `docs/NATIVE_ROUTES_IMPLEMENTATION.md`
- `docs/PROGRESS.md`
- `docs/PROTOCOL.md`
- `docs/SECURITY.md`
- `docs/TESTING.md`
- `package.json`
- `package-lock.json`
- `scripts/verify-web-app.mjs`

## Release recommendation

The branch is safe to merge after human review for the labeled local-demo scope. Do not claim real Google Maps/Places, hosted Supabase, live Devnet, or public deployment readiness until the corresponding external checks above pass. No remote is configured, so this branch cannot be pushed from the current workspace and must not be merged into `main` here.
