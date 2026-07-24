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

`npm run check` runs this website release sequence. The map-first suite covers
shared origin/destination selection, distinct markers, identical-coordinate
rejection, contributor-point/road-path separation, dynamic request validation,
debounce, cancellation, stale-response protection, caching, OSRM normalization,
fixture fallback, and explicit no-line failure. Editor coverage includes
add/drag/reorder/rename/behavior/remove/undo/clear/reset/10-point limits,
guidance normalization, and proof that guidance-only typing neither reroutes
nor enters undo history. It also covers payload v1 compatibility and v2
hashing, stable persistence keys, route/point comment signatures and
constraints, Explore visibility, detailed verification context, and
verification-first ranking unaffected by reactions.

The production-server E2E script starts `next start`, checks all public routes including the Native Route builder/detail, exercises route filtering, and verifies the missing-route 404. It does not require a map credential, wallet extension, or live third-party RPC.

### Foreground location coverage

Automated location and guidance tests use mocked browser APIs and cover:

- SSR-safe Geolocation and Permissions API adapters, private error mapping,
  one-shot deduplication, watch cleanup, and stale callback rejection;
- boolean-only preference persistence and returning-user behavior for granted,
  prompt, denied, and unavailable permission states;
- current-marker lifecycle, follow/recenter behavior, and proof that GPS
  updates do not rebuild community-route layers;
- proximity ranking bounds, separate access/rejoin overlays, routing refresh
  distance/time gates, and honest line-free failure states;
- ordered-point progress, poor-accuracy rejection, conservative off-route
  confidence, and all three recovery choices;
- source-level privacy regression checks against coordinate storage, URL state,
  analytics/logging, Supabase, and Solana writes.

These tests are not evidence of real-device GPS, production HTTPS permission
behavior, or a hosted routing provider. Run those checks separately and record
the browser, operating system, device, permission transition, accuracy, and
provider configuration.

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

Verify `/explore`, `/contribute?mode=native`, `/verify`, `/about`, and a Native Route detail at 375, 768, 1024, and 1440 CSS pixels. Check no horizontal overflow, defined map height, reachable controls, visible focus, card stacking, ordered text alternatives, dialogs/details fitting the viewport, map/card synchronization, OpenStreetMap/OpenFreeMap attribution, and a clean console.

Test once with network access to confirm the OpenFreeMap vector style, and once
with `tiles.openfreemap.org` blocked to confirm the local neutral-style
fallback. At every viewport, verify the location explanation, manual fallback,
44 px controls, loading announcement, permission-denial recovery, Stop/Forget,
collapsible ordered directions, and privacy/provider disclosure.

For real foreground-location QA, use HTTPS or a browser-supported localhost
secure context. Verify that the first visit does not prompt until the action,
returning `prompt`/`denied` states do not surprise-request, Start guidance is
the only watcher entry point, manual pan cancels follow, and Stop/Pause,
Forget, route reset, completion, and unmount end the watcher. Inspect browser
storage and network requests to confirm only the boolean preference is retained
and that current coordinates go only to the disclosed routing request when one
is intentionally made.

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

Repeat the same flow for a Native Route proposal. Confirm no signature occurs
while adding, moving, or refining points; inspect the route after each point
change rather than accepting an automatically selected path. Compare the
canonical off-chain v1 or v2 payload with its on-chain hash. Confirm calculated
geometry and directions are excluded, and verify comments/reactions remain in
Supabase rather than Solana. Add one route-wide and one point-targeted comment;
tampering with the signed target must fail, and reaction counts must not change
proposal votes, status, or reputation.

Hosted Supabase claims require applying migrations/seed twice in a disposable project, exercising anon RLS denial, signed actions, and repeat indexing. Do not call static SQL tests a hosted migration or RLS pass.

Never call a local simulation or unsigned fixture a Devnet success.
