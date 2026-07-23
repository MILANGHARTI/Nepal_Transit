# Map-first Native Route guidance

Date: 2026-07-23

## Product invariant

MGM does not decide a local contributor's route. The contributor chooses the
origin, destination, and important intermediate points. MGM's routing layer
follows roads between those ordered points, and the contributor refines the
points until the displayed road path matches their lived experience.

Contributor points and road geometry are separate domain concepts. Sparse
points must never be connected as a navigation line. If road guidance is
unavailable, MGM keeps the points visible, reports the limitation, and draws no
route line.

## Module 0 baseline

- Starting branch: `feature/live-road-routing`
- Starting commit: `22e6f9e42ec2dce39b254d4fbc5e131c3cfef213`
- Working branch: `feature/map-first-native-route-guidance`
- Remote: `origin` at `https://github.com/MILANGHARTI/Nepal_Transit.git`
- Package manager: npm 11.9.0 with committed `package-lock.json`
- Node.js: 25.6.1
- Rust: 1.93.1
- Solana CLI: 2.3.0
- Anchor CLI: 0.32.1

The starting worktree contained user changes that this feature must preserve:

- modified `app/api/native-routes/actions/route.ts`;
- untracked `lib/server/logger.ts`;
- untracked `lib/server/logger.test.ts`.

The starting branch was one commit ahead of `origin/main` and matched
`origin/feature/live-road-routing`.

## Starting implementation

- `NativeRouteBuilderWeb` is a 1,050-line client component containing the
  five-step wizard, state transitions, waypoint editing, review, and
  publication orchestration.
- `LocationSelectorWeb` provides route-name suggestions and makes manual
  coordinate entry prominent. Step 1 has no shared origin/destination
  map-selection mode.
- MapLibre renders contributor points separately from a `RoutePath`. It does
  not turn sparse contributor points into a line.
- `useRoadRouting` currently selects a compatible stored path or an approved
  deterministic fixture. It performs no dynamic routing request for arbitrary
  community points.
- Native Route points contain an ID, label, coordinates, and stop/pass-through
  behavior. They do not yet contain contributor guidance.
- Native Route comments target only the whole route.
- Canonical Native Route payloads support version 1 only.

## Baseline verification

`npm ci` completed after registry access was allowed. npm reported legacy peer
dependency warnings and 51 audit findings (21 low, 16 moderate, 13 high, and 1
critical); dependency remediation is outside this feature and must be reviewed
separately rather than applied with an unsafe forced update.

| Check                         | Result                     | Evidence or limitation                                                                                                                                                                         |
| ----------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run check`               | Failed before later checks | Prettier found existing issues in `app/api/native-routes/actions/route.ts`, `components/wallet/wallet-button.web.tsx`, `FORmilangharti.md`, and `providers/WalletProvider.tsx.code-workspace`. |
| `npm run lint`                | Failed                     | Existing `react-hooks/set-state-in-effect` violation in `components/wallet/wallet-button.web.tsx:15`.                                                                                          |
| App typecheck                 | Passed                     | `tsc --noEmit`.                                                                                                                                                                                |
| SDK typecheck                 | Passed                     | `tsc --noEmit -p packages/mgm-sdk/tsconfig.json`.                                                                                                                                              |
| Indexer typecheck             | Passed                     | `tsc --noEmit -p scripts/tsconfig.json`.                                                                                                                                                       |
| Unit/component tests          | Passed                     | 24 files, 97 tests.                                                                                                                                                                            |
| Production build              | Passed                     | Next.js 16.2.10 generated all 13 application routes.                                                                                                                                           |
| Production-server checks      | Passed                     | 13 happy-path checks; local port binding required sandbox approval.                                                                                                                            |
| `npm run program:check`       | Inconclusive               | Cargo remained idle with no compiler process or output for more than two minutes in both sandboxed and approved runs; both attempts were stopped without modifying files.                      |
| Anchor build/test/integration | Not run in Module 0        | Deferred because the prerequisite Cargo check stalled. This is a documented baseline limitation, not a passing result.                                                                         |

No external routing provider, hosted Supabase project, browser-wallet extension,
live Devnet transaction, or public deployment was exercised during this local
baseline.

## Implemented workflow

Step 1 now uses one shared MapLibre map. The contributor explicitly chooses
whether the next click sets the origin or destination, confirms or cancels the
choice, may drag either endpoint, edits the label, and can clear it. Search
remains available and direct coordinate entry is an advanced fallback. Origin
and destination have distinct colors and O/D labels; identical coordinates are
rejected.

The combined route editor then manages up to ten intermediate points. Each
ordered point has a stable key, label, coordinates, stop/pass-through behavior,
and an optional safe 300-character local guidance note. Add, drag, reorder,
rename, change behavior, remove, undo, clear, and reset remain contributor
actions. Guidance-only typing does not recalculate roads or pollute undo
history.

MGM sends the ordered coordinates and travel mode to a server routing boundary.
The OSRM-compatible adapter validates input and output, returns dense road
geometry, legs, directions, distance, duration, warnings, and provenance, and
never exposes provider configuration to the browser. Requests are debounced,
abortable, stale-response safe, and cached. Approved fixtures are deterministic
fallbacks. While a new request loads, the previous valid path may remain; after
a failure, points stay visible and no route line is drawn.

## Authorship, trust, and discussion

Contributor points express authorship. Calculated road geometry expresses only
provider guidance between those points. The two are not interchangeable:

- points, point order, behavior, and version-2 point guidance are contributor
  claims;
- geometry, directions, provider metadata, comments, and reactions are not
  signed route claims;
- comments may target the whole route or one stable point;
- likes and dislikes affect discussion counters only;
- verification remains one route-level on-chain confirm/challenge decision;
- exact endpoint matches are the strongest discovery signal, and independently
  verified routes outrank equally relevant pending routes.

Explore immediately shows a locally published demo proposal as pending with
zero votes. Detail and verification views show the complete ordered guide,
point roles, local notes, route-wide context, travel details, road provenance,
submitter reputation, and verification history without requiring the map to
carry meaning.

## Payload compatibility

Version 1 remains byte-for-byte compatible with its published canonical hash
vector and cannot contain point guidance. Version 2 commits stable point keys
and normalized point guidance in addition to the existing ordered route
content. Both versions are accepted by the TypeScript schema, SDK decoder, and
Anchor program; unsupported versions are rejected.

Only the SHA-256 route digest, payload version, mode, proposal identity, votes,
final state, and reputation effects are stored on Solana Devnet. Dense
geometry, turn instructions, labels, comments, reactions, raw GPS, photographs,
and personal travel history remain off-chain.

## Persistence and configuration

Migrations `0007_native_route_payload_v2.sql`,
`0008_map_first_native_route_guidance.sql`, and
`0009_native_route_waypoint_comments.sql` add version 2, stable point keys and
guidance, and point-targeted comments with a same-route composite foreign key.
Public roles remain read-only; signed write handlers retain nonce, freshness,
and signature checks.

Use `ROUTING_PROVIDER=fixture` for deterministic, network-free behavior. Use
`ROUTING_PROVIDER=osrm` with a server-only `OSRM_BASE_URL` for arbitrary
dynamic routes. Provider credentials or private endpoints must never use a
`NEXT_PUBLIC_` variable.

## Operational limitations

The included fixtures are demonstration data, not official transport-authority
guidance or live navigation. Public OSRM-compatible services may have usage
limits and no production SLA. Hosted Supabase, a browser wallet, live Devnet
transactions, a configured routing service, and public deployment must each be
verified in their target environment. There is no live/background GPS,
automatic route choice, token, reward, or mainnet payment flow.

## Final local verification

| Check                                            | Result                                                                                                        |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `npm ci`                                         | Passed; 51 dependency audit findings remain as recorded at baseline.                                          |
| App, SDK, and indexer strict typechecks          | Passed.                                                                                                       |
| `npm test`                                       | Passed: 26 files, 117 tests.                                                                                  |
| `npm run build`                                  | Passed: all 14 application routes generated.                                                                  |
| `npm run test:e2e`                               | Passed: 13 production-server checks.                                                                          |
| Rustfmt, Cargo check, and Clippy                 | Passed.                                                                                                       |
| `npm run program:test`                           | Passed: 20 Rust tests.                                                                                        |
| Anchor build and temporary-validator integration | Passed.                                                                                                       |
| `npm run format:check`                           | Baseline limitation remains: the same four pre-existing files are not Prettier-clean.                         |
| `npm run lint`                                   | Baseline limitation remains: the existing wallet hydration effect violates `react-hooks/set-state-in-effect`. |

The responsive browser pass exercised Explore, Contribute/Native Route,
Verify, About, and Native Route detail at 375, 768, 1024, and 1440 CSS pixels.
There was no horizontal overflow or clipped visible control. Map containers
had defined heights, selection confirm/cancel behavior was reachable, ordered
text alternatives remained present, and no browser runtime errors occurred.
Development emitted only the existing transitive WalletConnect critical
dependency warning.

This verification does not claim a hosted routing SLA, hosted Supabase RLS
test, browser-wallet transaction, new Devnet deployment, or public deployment.
