# MGM

MGM is a website for community-verified public transportation information in Nepal. The project uses a Next.js website for public access and an Anchor program on Solana Devnet as its trust layer.

> Native Routes feature build. The audited claim flow remains intact and the website now adds optional Google Maps/Places, a MapLibre fallback, contributor-selected routes and waypoints, Devnet Native Route proposals, signed off-chain comments/reactions, and deterministic trust ranking. Local demo mode remains available when external infrastructure is absent.

## Requirements

- Node.js 22.13 or newer (Node.js 24 LTS is recommended)
- npm 10 or newer
- Rust and Cargo
- Solana CLI 2.3.0
- Anchor CLI 0.32.1

The tested and missing local tool versions are recorded in [docs/COMPATIBILITY.md](docs/COMPATIBILITY.md).

## Website setup

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Route browsing works without a wallet or environment variables.

Available website routes:

- `/` — landing page
- `/about` — project charter and boundaries
- `/explore` — trust-ranked transit and Native Route search with synchronized cards and map
- `/routes/[routeId]` — route map, ordered stops, service data, and public claim history
- `/native-routes/[slug]` — Native Route map, ordered waypoints, trust history, and comments
- `/contribute` — the unchanged six-type claim flow plus a five-step Native Route builder
- `/verify` — existing claims plus Native Route confirm/challenge/finalize cards
- `/profile` — connected-wallet reputation, counters, and contribution history
- `/demo` — live browser-wallet and Devnet-client readiness

## Browser wallets and Devnet

MGM uses Solana Wallet Standard discovery through Wallet Adapter. Compatible installed wallets such as Phantom, Solflare, and Backpack appear in the connection dialog without wallet-specific bundles. Connection is always user initiated; MGM does not auto-connect.

The public site remains fully browsable without a wallet. Before any signed transaction, the client verifies the configured RPC against the Solana Devnet genesis hash, checks for Devnet SOL, enables preflight, and waits for confirmed RPC status. It never reports success from a signature alone.

`NEXT_PUBLIC_MGM_PROGRAM_ID` must remain blank until a real MGM Devnet deployment exists. A blank or invalid value keeps chain actions disabled instead of falling back to the local development program address.

When the value is blank, the contribution and verification pages provide a visibly labeled in-memory demonstration path. It requires a connected wallet identity, creates no Solana signature, never writes Supabase, and resets on reload. It must never be presented as Devnet activity.

## Optional Google Maps and Places

The website uses MapLibre by default and requires no Google credential. To opt in, enable Maps JavaScript API and Places API (New) in a billed Google Cloud project, create a browser key restricted to the deployed website origins and only those APIs, create a map ID, and set:

```text
NEXT_PUBLIC_GOOGLE_MAPS_ENABLED=true
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=<restricted browser key>
NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID=<map ID>
```

If the feature is disabled, the key is missing, or the loader fails, MGM explains the condition and switches to MapLibre. Google supplies only the optional street background and place-search interface. Contributor-reviewed MGM points remain the route source; Google does not verify Native Routes, and MGM does not store map tiles or Google-generated directions responses.

## Native Routes

A Native Route is a community suggestion built from ordered contributor-selected `[longitude, latitude]` points. Walking, bicycle, motorbike, car, bus, microbus, tempo, and mixed modes are supported. Waypoint editing is free and requests no signature. Final demo publication is unsigned and tab-local; final live publication creates one normal-fee Devnet transaction.

The canonical version-1 JSON payload includes the reviewed locations, ordered points, mode, duration, cost, and optional travel notes. Its SHA-256 digest goes to Solana; geometry, detailed places, warnings, comments, and reactions remain off-chain. Three independent verifiers plus the configured weight threshold are required before accepted/rejected finalization.

## TypeScript SDK

All client-side Solana helpers live in `packages/mgm-sdk`:

- deterministic PDAs for claims and Native Route proposals/verifications
- typed instruction builders for all ten MGM instructions
- account decoders for claims, proposals, verifications, routes, profiles, and protocol data while preserving 64-bit values as `bigint`
- Devnet-only confirmed transaction handling and normalized user-facing errors
- Devnet Solana Explorer transaction and address links

Run its strict typecheck with:

```bash
npm run sdk:typecheck
```

## Route data

Without Supabase credentials, MGM automatically uses the three audited transit fixtures plus clearly labeled Native Route proposal fixtures. To use a hosted Supabase project, apply the migrations and seed in order, then provide the publishable values from `.env.example`:

```text
supabase/migrations/0001_mgm_mvp.sql
supabase/migrations/0002_route_details.sql
supabase/migrations/0003_chain_index_sync.sql
supabase/migrations/0004_release_integrity.sql
supabase/migrations/0005_native_routes.sql
supabase/seed.sql
```

Never put a Supabase service-role key in a browser environment variable.

After a real Devnet deployment, synchronize confirmed program accounts from a trusted environment:

```bash
npm run index:devnet
```

This command requires the server-only `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `MGM_PROGRAM_ID`, and optional `SOLANA_DEVNET_RPC_URL` variables documented in `.env.example`. It needs no signing key. The same server-only key powers wallet-signed comment/reaction route handlers and confirmed-publication indexing; it is never bundled into the browser. The public website has read-only table access, and Solana remains the source of truth for final trust state.

## Quality checks

```bash
npm run format:check
npm run lint
npm run typecheck
npm run sdk:typecheck
npm run indexer:typecheck
npm test
npm run build
npm run test:e2e
```

Run all website checks with:

```bash
npm run check
```

## Anchor program

Install the pinned Solana and Anchor versions first, then run:

```bash
npm run program:check
npm run program:build
npm run program:test
npm run program:test:integration
```

`program:check` performs a normal Rust host compilation, `program:test` runs the protocol rule tests, and `program:build` performs the Solana SBF and IDL build through Anchor. `program:test:integration` creates a throwaway keypair in the system temporary directory, deploys the program to a temporary local validator, executes the complete instruction flow, and deletes the keypair afterward. It never targets Devnet.

The protocol supports:

- singleton protocol initialization and authority-controlled pause state
- pseudonymous contributor profiles starting at 100 reputation
- authority-registered route PDAs containing hashes, not route geometry
- typed fare, status, stop, delay, crowd, and road-condition claims
- one verification PDA per claim and verifier wallet
- Native Route proposal PDAs containing a versioned route hash and bounded mode enum
- one Native Route verification PDA per proposal and verifier wallet
- permissionless finalization after at least three independent verifications
- accepted/rejected route counters and bounded reputation updates

See [docs/BLOCKCHAIN.md](docs/BLOCKCHAIN.md) and [docs/PROTOCOL.md](docs/PROTOCOL.md) for PDA seeds, account fields, thresholds, and finalization requirements. Deployment is an operator action and is never inferred from local build artifacts.

## Repository layout

```text
app/                  Next.js App Router entry point
components/           layout, claims, reputation, route, map, wallet, and UI components
features/claims/      claim validation, chain actions, demo rules, fixtures, and index reads
features/native-routes/ Native Route schemas, ranking, chain/gateway actions, fixtures, and rules
features/routes/      validated fixtures, search, formatting, and route data loading
lib/hashing/          canonical claim and Native Route SHA-256 helpers
programs/mgm_protocol Anchor program, accounts, rules, and tests
packages/mgm-sdk/     TypeScript PDAs, instructions, decoders, transactions, and links
supabase/             versioned PostgreSQL migrations and demo seed
tests/                frontend and protocol tests
test/                 shared Vitest setup
scripts/              local-validator and trusted Devnet index maintenance scripts
docs/                 project and milestone documentation
```

## Scope and safety

- Website only; no Expo, React Native, Android, or iOS application.
- Solana Devnet only; no custom token or mainnet payments.
- Raw GPS, route geometry, photos, and personal travel history stay off-chain.
- Never commit private keys, seed phrases, service-role keys, or deployment keypairs.
- MGM is not an official government or transportation-authority service.

## Release documentation

- [Deployment runbook](docs/DEPLOYMENT.md)
- [Blockchain integration](docs/BLOCKCHAIN.md)
- [Database and indexer](docs/DATABASE.md)
- [Security policy](docs/SECURITY.md)
- [Testing](docs/TESTING.md)
- [Three-minute demo](docs/DEMO.md)
- [Final audit report](docs/FINAL_AUDIT.md)
