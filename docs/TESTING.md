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

`npm run check` runs this website release sequence. Vitest covers route fixtures/filtering/rendering, claim validation and hashing, demo rules, disconnected/error/empty states, transaction pending/confirmed/failed states, verification controls, profile rendering with large counters, PDA/instruction encoding, Devnet guards, and error normalization.

The production-server E2E script starts `next start`, checks all public routes, exercises route filtering and route detail, and verifies the missing-route 404. It does not require a wallet extension or live third-party RPC.

## Anchor

```bash
npm run program:fmt
npm run program:lint
npm run program:check
npm run program:test
npm run program:build
npm run program:test:integration
```

Rust unit tests cover initialization, route/claim validation, self and duplicate rejection, confirmation/challenge outcomes, thresholds, expiry, finalized claims, pause behavior, reputation, arithmetic-sensitive bounds, and maximum account serialization. The integration harness uses a temporary local validator and temporary payer keypair.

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

Never call a local simulation or unsigned fixture a Devnet success.
