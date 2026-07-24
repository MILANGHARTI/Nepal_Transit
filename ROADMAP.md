# MGM MVP roadmap

Work proceeds one milestone at a time. Each milestone ends with formatting, linting, typechecking, relevant tests, a production website build, applicable Anchor checks, and a progress update.

## Milestone 1 — foundation

- inspect and pin the compatible toolchain
- initialize Next.js App Router and Anchor workspaces
- configure strict TypeScript, Tailwind CSS, ESLint, and Prettier
- create the repository structure and baseline scripts
- verify local start, production website build, and available Anchor checks

Status: complete. The website checks, development-server response, Rust checks/tests, and full Anchor SBF build pass with the pinned toolchain.

## Milestone 2 — website shell

- civic design system and responsive layout
- landing page, navigation, footer, and placeholder feature pages

Status: complete. The responsive shell, public product narrative, About page, accessible navigation, and staged feature routes pass the production checks.

## Milestone 3 — public route data

- versioned Supabase schema and exactly three demo routes
- explore, route details, stops, search, and open-source map

Status: complete. The three validated routes load from Supabase when configured, fall back locally, support ordered origin/destination search, and render in detailed MapLibre views.

## Milestone 4 — Solana protocol

- Anchor accounts and instructions
- claims, unique verification, finalization, and bounded reputation
- protocol tests

Status: complete. The program builds to SBF and IDL with deterministic PDAs, typed claims, one-vote-per-wallet enforcement, permissionless weighted finalization, atomic reputation updates, pause handling, and 12 protocol rule tests plus the generated Anchor ID test.

## Milestone 5 — TypeScript Solana client

- PDA and instruction SDK
- browser-wallet connection and Devnet transaction handling
- Solana Explorer links

Status: complete. The strict SDK derives all MGM PDAs, builds all seven instructions, decodes five account types, confirms Devnet-only sends, and generates Explorer links. The website discovers Wallet Standard browser wallets without auto-connect and clearly disables chain mode when no deployed program ID is configured.

## Milestone 6 — contribution flow

- validated claim form
- pending-claim verification UI
- contributor profile and indexed-chain synchronization

Status: complete. The website validates and reviews all six claim types, supports guarded Devnet claim/verification/finalization transactions, mirrors the rules in a clearly labeled in-memory demo, reads live or indexed contributor profiles, and synchronizes confirmed program accounts through a service-role-only operator job.

## Milestone 7 — release readiness

Status: completed locally with documented external deployment limitations.

- end-to-end verification and error handling
- responsive polish and accessibility
- public website deployment, README, and three-minute demo flow

Do not begin a later milestone until the current milestone's checks and unresolved issues are reported.

## Milestone 8 — optional maps and Native Routes

Status: implementation and local verification complete; external Google, hosted Supabase, live Devnet, wallet-extension, and public-deployment checks remain configuration-dependent.

- optional Google Maps JavaScript/Places API (New) with MapLibre fallback
- synchronized Explore ranking, travel-mode filters, sorting, and honest no-result state
- five-step Native Route builder with ordered editable waypoints and canonical hashing
- dedicated Anchor proposal, verification, and finalization instructions
- SDK, confirmed-account indexer, versioned migration, and idempotent demo seed
- wallet-signed comments, likes/dislikes, deletion, reports, cooldown, and replay protection
- accessibility, responsive layout, tests, documentation, and three-minute demo update

No stored Google directions response, live GPS, custom token, reward, payment, mainnet flow, or native application was added.

## Milestone 9 — road-following guidance

Status: implementation and local automated verification complete; real Google credentials, verified destination Place ID, and public deployment remain external.

- separate important markers from navigable road geometry across Google and MapLibre
- current Routes Library `Route.computeRoutes()` adapter with minimal fields, debounce, and stale-response protection
- primary Satdobato-to-King's College road-snapped demonstration with ordered text directions and OSM/OSRM fallback provenance
- walking, bicycle, car, and explicit Nepal motorbike approximation behavior
- Native Route editor with maximum 10 intermediate guidance points and pass-through/stop intent
- migration `0006_road_routing.sql`, canonical hash update, tests, and operational documentation

At the time of this milestone, live/following GPS remained outside the active
scope. Milestone 11 later introduced narrowly scoped, privacy-conscious
foreground location without changing stored route or trust data.

## Milestone 10 — map-first local route authorship

Status: implementation and local verification complete; hosted routing,
Supabase, live-wallet, and public-deployment evidence remain
configuration-dependent.

- one shared map for explicit origin and destination selection
- ordered stop/pass-through guidance points with stable IDs and optional local notes
- server-side OSRM-compatible routing with debounce, cancellation, cache, and honest failure states
- payload version 2 while preserving the exact version-1 hash contract
- versioned persistence for point guidance and route/waypoint-scoped comments
- detailed Explore, route-detail, and verification views
- exact-endpoint and verification-first ranking unaffected by comment popularity
- responsive, accessible editor controls and text alternatives

The controlling rule is permanent: MGM follows roads between a local's chosen
points and lets the local refine them. MGM does not decide the route for them.

## Milestone 11 — privacy-conscious foreground location

Status: implementation, automated coverage, and responsive browser inspection
complete; real-device geolocation, hosted routing, production HTTPS, and public
deployment remain external checks.

- optional one-shot current-location origin in Explore and Contribute
- explicitly started, foreground-only community-route guidance
- separate current marker, access leg, community route, and rejoin leg
- rate-limited temporary routing, ordered-point progress, and conservative
  off-route recovery
- denial recovery, manual fallbacks, accessible controls, and responsive text
  guidance
- boolean-only remembered preference with no coordinate or movement storage

The controlling privacy rule is permanent: live location is temporary user
context—not route data, verification data, reputation input, Supabase data, or
blockchain data. The only exception is an origin that a contributor edits,
reviews, separately acknowledges, and deliberately publishes through the
existing community-route flow.
