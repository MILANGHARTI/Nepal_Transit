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
