# Progress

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
- deploy and initialize the Anchor program on Devnet with an external authority wallet
- run the live multi-wallet Devnet smoke test
- configure a Git remote and push `release/mvp-audit`

The inactive Expo/reward prototype remains excluded and is not part of the release. It was preserved because the newly initialized repository has no history proving safe deletion.

## Google Maps and Native Routes — 2026-07-20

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
