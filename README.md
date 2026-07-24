# MGM — Nepal Transit Commons

<div align="center">

**Know before you board.**

Community-verified public transport information for Nepal, with public route discovery on the web and a transparent trust trail on Solana Devnet.

[![CI](https://github.com/MILANGHARTI/Nepal_Transit/actions/workflows/ci.yml/badge.svg)](https://github.com/MILANGHARTI/Nepal_Transit/actions/workflows/ci.yml)
[![Live demo](https://img.shields.io/badge/live-Vercel-000000?logo=vercel)](https://nepal-transit.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Solana](https://img.shields.io/badge/Solana-Devnet-14F195?logo=solana&logoColor=000000)](https://explorer.solana.com/address/5AXn9TTKMhbtwAMGqLDqWYeQKsqvCynY3CCpL3cVVzPg?cluster=devnet)

[Live application](https://nepal-transit.vercel.app) · [Three-minute demo](docs/DEMO.md) · [Architecture](docs/ARCHITECTURE.md) · [Deployment](docs/DEPLOYMENT.md) · [Final audit](docs/FINAL_AUDIT.md)

</div>

> [!IMPORTANT]
> MGM is a public-interest hackathon project, not an official government or transport-authority service. All seeded routes are clearly marked demonstration data.

## Product at a glance

MGM turns scattered local transit knowledge into information commuters can inspect and verify. Anyone can browse the three canonical demonstration transit routes and clearly labeled Native Route proposals without an account or wallet. A browser wallet is only required when a contributor submits or verifies an update.

For Native Routes, the local contributor remains the author: they choose the
origin, destination, and important guidance points. MGM follows roads between
those ordered points and lets the contributor refine them until the displayed
route matches lived experience. MGM never silently substitutes a route of its
own.

| Capability       | MVP behavior                                                                         |
| ---------------- | ------------------------------------------------------------------------------------ |
| Route discovery  | Search three canonical transit routes and clearly separated Native Route proposals   |
| Route details    | Ordered stops, fare, service status, trust history, and road guidance when available |
| Community claims | Fare, stop, delay, crowd, road-condition, and service-status updates                 |
| Verification     | Independent confirm/challenge votes and permissionless finalization                  |
| Reputation       | Simple pseudonymous contributor reputation tied to a wallet                          |
| Maps             | Free, keyless MapLibre/OpenFreeMap street map with a safe local fallback             |
| Data             | Supabase when configured; validated local fixtures when it is not                    |
| Trust layer      | Anchor program deployed to Solana Devnet—never mainnet                               |

## Screenshots

### Route discovery

![MGM route explorer showing community routes on a free street map](docs/screenshots/route-explorer.png)

### Public landing page

![MGM landing page with the Know before you board message](docs/screenshots/home.png)

## Why MGM

Public transport knowledge in Nepal is often current but informal: commuters know which vehicle to take, what it costs, and whether a route is operating, yet that information can be difficult to discover or validate. MGM provides a focused public workflow:

1. Browse route information without creating an account.
2. Submit an update with a browser wallet.
3. Let independent commuters confirm or challenge it.
4. Finalize the outcome on Solana Devnet and expose the history publicly.

The system deliberately avoids tokens, payments, background location tracking,
and speculative incentives. Optional foreground location is temporary browser
context under the user's control; trust comes from attributable verification,
not location evidence or financial rewards.

## Architecture

```mermaid
flowchart LR
    U["Public web user"] --> W["Next.js application"]
    W --> M["MapLibre + OpenFreeMap"]
    W --> D{"Supabase configured?"}
    D -->|Yes| S["Searchable route and indexed chain data"]
    D -->|No| F["Validated local demo fixtures"]
    W --> C["Browser wallet"]
    C --> P["MGM Anchor program\nSolana Devnet"]
    P --> I["Trusted server-side indexer"]
    I --> S
```

Only hashes, claim state, verification outcomes, route counters, and reputation
are finalized on-chain. Route geometry, photographs, raw GPS, and personal
travel history stay off-chain. An optional one-shot position can help choose an
origin, and an explicitly started foreground watch can provide temporary
guidance while Explore is open. MGM stores only the user's boolean location
preference—never coordinates or movement history.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/PROTOCOL.md](docs/PROTOCOL.md), and [docs/DATABASE.md](docs/DATABASE.md) for the complete trust and data model.

## Verified Devnet deployment

| Item                   | Address                                                                                                                                              |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Network                | Solana Devnet                                                                                                                                        |
| Program                | [`5AXn…VzPg`](https://explorer.solana.com/address/5AXn9TTKMhbtwAMGqLDqWYeQKsqvCynY3CCpL3cVVzPg?cluster=devnet)                                       |
| Protocol PDA           | [`C7d4…quyc`](https://explorer.solana.com/address/C7d46r38hEgh6LiVSxGHbyQDLfquh1jTQYGHeu4oquyc?cluster=devnet)                                       |
| Deployment transaction | [`GL7z…Th6G`](https://explorer.solana.com/tx/GL7z2w3KhGy6E9WBLnLUfL6sE798wv4TCW87aa2qN5aED8CS6BsZjsjqcVAoXzJC4oH5srBxYZTbsyr8UadTh6G?cluster=devnet) |

The initialized protocol requires three independent verifiers and a verification weight of 30. Three canonical demonstration-route PDAs are registered. Deployment keys are intentionally stored outside this repository and are never required to browse the website.

## Technology

- **Web:** Next.js 16 App Router, React 19, strict TypeScript, Tailwind CSS
- **Trust layer:** Solana Devnet, Anchor 0.32.1, Rust
- **Wallets:** Solana Wallet Standard through Wallet Adapter
- **Data:** Supabase PostgreSQL with versioned migrations and local fixture fallback
- **Maps:** MapLibre GL, OpenFreeMap, OpenStreetMap data, stored fixtures, and an optional server-side OSRM-compatible routing provider
- **Validation:** Zod at application boundaries
- **Quality:** ESLint, Prettier, Vitest, strict type checks, production builds, browser E2E smoke checks, Rustfmt, Clippy, Cargo tests
- **Delivery:** GitHub Actions and Vercel

## Run locally

### Prerequisites

- Node.js 22.13+ (Node.js 24 LTS recommended)
- npm 10+
- Rust and Cargo for program checks
- Solana CLI 2.3.0 and Anchor CLI 0.32.1 for Anchor build/deployment workflows

### Start the website

```bash
git clone https://github.com/MILANGHARTI/Nepal_Transit.git
cd Nepal_Transit
npm clean-install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The site works immediately with validated local fixtures; no wallet, map key, Supabase project, or paid API is required for browsing.

### Public environment variables

```dotenv
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SOLANA_RPC_URL=https://api.devnet.solana.com
NEXT_PUBLIC_MGM_PROGRAM_ID=5AXn9TTKMhbtwAMGqLDqWYeQKsqvCynY3CCpL3cVVzPg
```

Supabase is optional for the public demo. Server-only indexer and write-path variables are documented in [.env.example](.env.example) and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Never expose a service-role key through a `NEXT_PUBLIC_` variable.

Dynamic routing is also optional. `ROUTING_PROVIDER=fixture` makes no external
requests. Set `ROUTING_PROVIDER=osrm` and a server-only `OSRM_BASE_URL` to
calculate roads for arbitrary contributor points. A provider failure keeps the
points and text available and removes the route line; MGM never falls back to a
misleading straight segment.

## Quality gates

The GitHub Actions workflow runs the complete website release gate and an independent Rust program gate on every push and pull request.

```bash
# Formatting, lint, all TypeScript projects, unit/component tests,
# production build, and 13 browser E2E checks
npm run check

# Rust formatting, Clippy, and protocol tests
npm run program:fmt
npm run program:lint
npm run program:test

# Anchor SBF/IDL and throwaway local-validator integration
npm run program:build
npm run program:test:integration
```

| Automated check              | Command                                                   | CI  |
| ---------------------------- | --------------------------------------------------------- | :-: |
| Formatting                   | `npm run format:check`                                    |  ✓  |
| ESLint                       | `npm run lint`                                            |  ✓  |
| Strict app/SDK/indexer types | `npm run typecheck`, `sdk:typecheck`, `indexer:typecheck` |  ✓  |
| Unit and component tests     | `npm test`                                                |  ✓  |
| Production build             | `npm run build`                                           |  ✓  |
| Browser smoke suite          | `npm run test:e2e`                                        |  ✓  |
| Rustfmt, Clippy, Cargo tests | `npm run program:fmt`, `program:lint`, `program:test`     |  ✓  |

Read the test strategy and current evidence in [docs/TESTING.md](docs/TESTING.md) and [docs/FINAL_AUDIT.md](docs/FINAL_AUDIT.md).

## Repository layout

```text
app/                    Next.js routes, metadata, and server handlers
components/             Browser integrations and reusable interface components
features/               Claims, routes, Native Routes, repositories, and rules
lib/                    Shared hashing, metadata, and Supabase helpers
packages/mgm-sdk/       PDAs, instructions, decoders, transactions, and links
programs/mgm_protocol/  Anchor program, accounts, rules, and Rust tests
scripts/                E2E, Devnet initialization, indexing, and verification
supabase/               Versioned migrations and clearly labeled demo seed
docs/                   Architecture, security, testing, deployment, and demo docs
```

## Data and map integrity

- Exactly three canonical Nepal transit routes ship with the MVP, all labeled as demonstration data; Native Route fixtures are shown separately as community proposals.
- A route line is rendered only when valid stored road guidance exists; MGM does not draw deceptive straight lines between sparse markers.
- Native Route payload version 2 commits ordered contributor point IDs, behavior, coordinates, and optional point guidance. Calculated road geometry, directions, and discussion remain off-chain and outside the hash.
- Comments may discuss the route as a whole or one stable contributor point. Reactions improve discussion usefulness only; they never affect verification status or reputation.
- Search favors exact endpoints and independently verified knowledge. Popularity cannot turn a pending proposal into a verified route.
- OpenFreeMap provides the keyless vector basemap. A local neutral style preserves route-point usability if remote map resources fail.
- The project does not scrape or bulk-download community tile servers.
- MGM does not claim parity with proprietary traffic, live navigation, or global place inventories.

## Security and privacy

- Browsing never requires a wallet.
- Wallet connection is explicit and user initiated; MGM does not store seed phrases or private keys.
- Signed transactions are restricted to the configured Solana Devnet genesis hash, use preflight, and wait for confirmed status.
- Client and API input is validated with Zod.
- Raw GPS, route geometry, photographs, and personal travel history remain off-chain.
- Live coordinates remain in browser memory, are cleared by the user or
  foreground-guidance lifecycle, and are never sent to Supabase, Solana,
  analytics, logs, cookies, or coordinate-bearing URLs. A configured routing
  provider may receive a current point only when calculating a temporary access
  or rejoin path, as disclosed in the interface.
- No custom token, reward flow, mainnet payment, or DAO governance exists.

Please review [docs/SECURITY.md](docs/SECURITY.md) before reporting a vulnerability. Do not disclose secrets or exploitable details in a public issue.

## Demo and release documentation

- [Three-minute presentation flow](docs/DEMO.md)
- [Deployment and rollback runbook](docs/DEPLOYMENT.md)
- [Blockchain integration](docs/BLOCKCHAIN.md)
- [Database and indexer](docs/DATABASE.md)
- [Road-routing implementation](docs/ROAD_ROUTING_IMPLEMENTATION.md)
- [Map-first Native Route workflow](docs/MAP_FIRST_NATIVE_ROUTE.md)
- [Compatibility matrix](docs/COMPATIBILITY.md)
- [Final audit report](docs/FINAL_AUDIT.md)

## Project boundaries

MGM is intentionally a website-only, three-route Devnet MVP. It does not
include native mobile releases, background location tracking, retained
location history, nationwide route coverage, AI, a token, monetary rewards,
mainnet payments, ZK identity, or governance. Foreground location is optional,
temporary, and never verification or blockchain data. These boundaries keep
the submission inspectable, honest, and safe.

## Acknowledgements

MGM uses OpenStreetMap data through OpenFreeMap for the public basemap and stored OpenStreetMap/OSRM-derived geometry for its reviewed road-guidance demonstration. Map data remains subject to the respective provider and contributor terms and attribution requirements.

---

<div align="center">
Built in Nepal for a clearer, more trustworthy public-transit experience.
</div>
