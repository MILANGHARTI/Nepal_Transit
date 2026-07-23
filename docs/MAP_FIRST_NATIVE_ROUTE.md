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

## Existing implementation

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
