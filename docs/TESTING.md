# Testing

## Website and SDK

```bash
npm clean-install
npm run format:check
npm run lint
npm run typecheck
npm run sdk:typecheck
npm run indexer:typecheck
npm test
npm run build
npm run test:e2e
```

`npm run check` runs this website release sequence. The Native Route feature suite currently totals 20 Vitest files and 80 tests. It adds map configuration/loader-failure fallback, Explore search/filter/sort/card-map synchronization/no-results, builder steps/reorder/remove/undo/review, payload validation and fixed hashing, comment create/validation/reaction rollback/delete/report, Ed25519 signed actions, RLS/migration contracts, ranking, Native Route verification cards, SDK PDAs/instructions/decoders, and demo rules to all existing claim/profile/transaction coverage.

The production-server E2E script starts `next start`, checks all public routes including the Native Route builder/detail, exercises route filtering, and verifies the missing-route 404. It runs with Google disabled and does not require a wallet extension or live third-party RPC.

## Anchor

```bash
npm run program:fmt
npm run program:lint
npm run program:check
npm run program:test
npm run program:build
npm run program:test:integration
```

Twenty Rust unit tests cover initialization, route/claim and Native Route proposal validation, self and duplicate rejection, confirmation/challenge outcomes, thresholds, expiry, finalized immutability, pause behavior, reputation bounds, checked arithmetic, and maximum claim/proposal serialization. The expanded integration harness uses a temporary local validator and temporary payer keypair to test claim plus accepted/rejected Native Route lifecycles, early/repeated finalization, wrong relationships, duplicate/self verification, and pause enforcement.

## Browser and responsive QA

Verify `/explore`, `/contribute?mode=native`, `/verify`, `/about`, and a Native Route detail at 375, 768, 1024, and 1440 CSS pixels. Check no horizontal overflow, defined map height, reachable controls, visible focus, card stacking, ordered text alternatives, dialogs/details fitting the viewport, map/card synchronization, and a clean console. Automated tests mock Google and never call a billable API.

Build once with Google disabled and once with `NEXT_PUBLIC_GOOGLE_MAPS_ENABLED=true` plus non-secret test-shaped browser configuration. That proves compile-time configuration only; it does not prove a real Google map. A real configured-map claim requires manual testing with a valid billed, origin/API-restricted key.

## Manual Devnet smoke test

Only run after deployment and funding are intentionally available:

1. Run `npm run verify:devnet` with `MGM_PROGRAM_ID` and the intended RPC.
2. Confirm three route PDAs are registered from the canonical hashes.
3. Open the production website in a clean browser profile.
4. Browse routes before connecting.
5. Connect wallet A with Devnet SOL and submit a claim.
6. Confirm the Explorer link shows a successful Devnet transaction.
7. Use three other wallets to confirm/challenge; verify self and duplicate attempts fail.
8. Finalize, then confirm route/profile accounts and the Supabase index agree.
9. Retry finalization and verify it fails.

Repeat the same flow for a Native Route proposal. Confirm no signature occurs while adding/moving points, compare the canonical off-chain payload with its on-chain hash, and verify comments/reactions remain in Supabase rather than Solana.

Hosted Supabase claims require applying migrations/seed twice in a disposable project, exercising anon RLS denial, signed actions, and repeat indexing. Do not call static SQL tests a hosted migration or RLS pass.

Never call a local simulation or unsigned fixture a Devnet success.
