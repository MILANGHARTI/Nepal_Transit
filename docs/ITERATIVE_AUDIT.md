# MGM Iterative Audit

## Starting state

- Branch: `release/mvp-audit`
- Commit: `15e4a9b19d9d61ef68d736b633ab6eb13fe90895` (`audit and refine MGM MVP`)
- Package manager: npm `11.9.0`, selected by `package-lock.json`
- Node version: `25.6.1`
- Rust version: `rustc 1.93.1`, Cargo `1.93.1`
- Solana version: `2.3.0` (Agave)
- Anchor version: `0.32.1`
- Program ID: `Fg6PaFpoGXkYsidMpWxTWqkYqVGNgtGeK2hRZqkTV7v` (committed local placeholder)
- Cluster: Solana Devnet for configured live mode; temporary local validator for deterministic integration tests
- Existing uncommitted changes: none before this report was created
- Known limitations: no Git remote; no deployed MGM Devnet program or funded multi-wallet environment; no configured Supabase project or local PostgreSQL/Supabase/Docker tooling; no public hosting target; no real browser wallet extension; generated `target/deploy` keypair is ignored and is not the committed placeholder identity; Anchor SBF post-processing emitted non-fatal toolchain warnings in the preceding audit

Actual secret values are intentionally excluded from this report.

## Cycle 1

### Result

PASS WITH WARNINGS

All repository-controlled release checks and the deterministic claim lifecycle passed after one targeted repair. Live Devnet, hosted Supabase, real wallet, and public-host checks are external limitations rather than local test failures.

### Commands executed

| Command                                                    | Result             | Notes                                                                                                                                                |
| ---------------------------------------------------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git status`, `git branch --show-current`, `git remote -v` | Pass               | Correct branch, clean starting tree, no remote.                                                                                                      |
| `npm clean-install --ignore-scripts`                       | Pass               | Lockfile-preserving install; 930 packages installed and 0 vulnerabilities reported.                                                                  |
| `npm run format:check`                                     | Pass after repair  | Initially found formatting in the new metadata utility; `npm run format` corrected it.                                                               |
| `npm run lint`                                             | Pass               | No lint findings or suppressions added.                                                                                                              |
| `npm run typecheck`                                        | Pass               | Strict application TypeScript.                                                                                                                       |
| `npm run sdk:typecheck`                                    | Pass               | SDK substitute for the SDK portion of the requested TypeScript verification.                                                                         |
| `npm run indexer:typecheck`                                | Pass               | Trusted indexer TypeScript.                                                                                                                          |
| `npm test`                                                 | Pass               | Repository equivalent for the unavailable `test:web` script; 9 files and 42 tests after the repair.                                                  |
| `npm audit --omit=dev`                                     | Pass               | 0 production dependency vulnerabilities.                                                                                                             |
| `npm run program:fmt`                                      | Pass               | Rust formatting.                                                                                                                                     |
| `npm run program:lint`                                     | Pass               | Clippy with warnings denied.                                                                                                                         |
| `npm run program:test`                                     | Pass               | 16 Rust tests.                                                                                                                                       |
| `npm run program:build`                                    | Pass with warnings | Anchor SBF/IDL build passed; known dual-crate/LTO and syscall post-processing warnings remain.                                                       |
| `npm run program:test:integration`                         | Pass               | Repository's `anchor test` equivalent; real temporary local-validator accepted/rejected lifecycles and negative rules passed.                        |
| `npm run build`                                            | Pass               | Next production build generated 11 routes.                                                                                                           |
| `npm run test:e2e`                                         | Pass               | 10 production-server checks.                                                                                                                         |
| Production artifact origin/secret scan                     | Pass               | 0 localhost origins after repair and no server-only secret names in client assets.                                                                   |
| Browser QA at 375, 768, 1024, and 1440 px                  | Pass               | Navigation, search, route/map, form validation, disconnected errors, verify/profile states, 404, demo warning, overflow, and console errors checked. |
| Supabase clean migration and seed                          | Blocked externally | `psql`, Supabase CLI, Docker, and project configuration are unavailable.                                                                             |
| Devnet/public deployment smoke                             | Blocked externally | No program deployment, funded wallets, Supabase configuration, or hosting target is available.                                                       |

### Problems found

1. **Medium:** a production build without `NEXT_PUBLIC_SITE_URL` embedded `http://localhost:3000` in Open Graph and Twitter image metadata.
2. **Low:** Anchor's successful SBF build continues to emit toolchain post-processing warnings.
3. **External:** live Supabase, Devnet multi-wallet, real wallet rejection/switching, delayed indexing, and public-host behavior cannot be reproduced in the supplied environment.

### Root causes

1. The metadata resolver used the same localhost fallback for development and production.
2. The Anchor program retains both `cdylib` and `lib` crate types so the SBF program and host rule tests share one crate; the local Solana toolchain's post-processor also does not recognize its listed runtime syscalls.
3. No external credentials, deployments, funded wallets, database/runtime tooling, remote, or hosting target were supplied.

### Fixes completed

1. Added a pure metadata-origin resolver that uses localhost only in development and the reserved `https://mgm.invalid` origin in other unconfigured environments.
2. Made missing or invalid public-site configuration emit `noindex, nofollow` instead of an indexable incorrect canonical origin.
3. Added four resolver tests and documented the required production HTTPS origin and safe fallback behavior.

### Regressions checked

1. Formatting, ESLint, strict TypeScript, and 42 frontend/domain/SDK tests passed.
2. The fresh Next build and 10-check production E2E passed; generated artifacts contained 0 localhost origins and used `noindex, nofollow` with the reserved fallback.
3. Responsive browser flows at all required widths remained free of horizontal overflow and console errors.
4. The Anchor build and full local-validator lifecycle had already passed in the same cycle and were unaffected by the server-only metadata change.

### Remaining issues

1. **Low, nonblocking:** Anchor toolchain warnings remain; reproduce with `npm run program:build`. Recommended action: validate the exact deployment artifact on Devnet before enabling chain mode and revisit crate packaging after the hackathon.
2. **Medium, nonblocking for the labeled local demo:** Supabase migrations/RLS/seed/indexer were not executed. Recommended action: provision a disposable Supabase project, apply migrations `0001`–`0004`, run the seed twice, test anonymous write rejection, and run the indexer twice.
3. **Medium, nonblocking for the labeled local demo:** real wallet/Devnet/public-host flows are unverified. Recommended action: follow `docs/TESTING.md` with four funded Devnet wallets after program-ID synchronization and deployment.
4. **Low, nonblocking:** manual browser coverage used Chromium; Safari, Firefox, screen readers, and automated axe tooling are unavailable.

### Files changed

- `.env.example`
- `app/layout.tsx`
- `lib/metadata/site.ts`
- `lib/metadata/site.test.ts`
- `vitest.config.ts`
- `docs/DEPLOYMENT.md`
- `docs/SECURITY.md`
- `docs/ITERATIVE_AUDIT.md`

### Next cycle focus

- No second repair cycle is required because no repository-controlled failure remains.
- Run the required separate clean verification from a new dependency installation, then perform the Git safety review.

## Cycle 2

### Result

PASS WITH WARNINGS

The first separate clean pass found only an unformatted newly appended audit report. After the mechanical repair, the complete repository-controlled verification matrix passed again.

### Commands executed

| Command                              | Result             | Notes                                                                                                                                       |
| ------------------------------------ | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm clean-install --ignore-scripts` | Pass               | Separate lockfile-preserving installation; 930 packages and 0 vulnerabilities.                                                              |
| Initial `npm run check`              | Fail — fixed       | Stopped at `format:check` because `docs/ITERATIVE_AUDIT.md` needed Prettier formatting; no later website step was falsely counted.          |
| `npm run format`                     | Pass               | Mechanical report-only correction.                                                                                                          |
| Repeated `npm run check`             | Pass               | Format, lint, three TypeScript checks, 42 tests, 11-route build, and 10 production E2E checks.                                              |
| `npm run program:fmt`                | Pass               | Rust formatting after the repair.                                                                                                           |
| `npm run program:lint`               | Pass               | Clippy with warnings denied.                                                                                                                |
| `npm run program:test`               | Pass               | 16 Rust tests.                                                                                                                              |
| `npm run program:build`              | Pass with warnings | Same documented Anchor toolchain warnings.                                                                                                  |
| `npm run program:test:integration`   | Pass               | Full temporary local-validator instruction lifecycle.                                                                                       |
| `npm audit`                          | Pass               | 0 known vulnerabilities.                                                                                                                    |
| Final artifact/security assertions   | Pass               | No production localhost origin, client secret names, tracked generated credentials, TypeScript suppressions, or non-SDK PDA implementation. |

### Problems found

1. **Low:** the Cycle 1 report had not been processed by Prettier before the first final clean gate.

### Root causes

1. The report was appended after the preceding formatting check and contained Markdown table/list wrapping that differed from the repository's Prettier output.

### Fixes completed

1. Ran the repository formatter and retained the report content without suppressing the formatting gate.

### Regressions checked

1. The full website release sequence passed after the report-only repair.
2. Rust format, Clippy, 16 tests, Anchor SBF/IDL build, and the local-validator accepted/rejected lifecycle passed.
3. Final generated assets and the tracked-file set remained free of localhost production metadata and sensitive/generated files.

### Remaining issues

1. The same external Supabase, Devnet, real-wallet, public-hosting, cross-browser, and automated-accessibility limitations from Cycle 1 remain.
2. The same low-severity Anchor toolchain warnings remain; the deterministic local-validator runtime passed.

### Files changed

- `docs/ITERATIVE_AUDIT.md` (formatting only in this cycle)

### Next cycle focus

- No third repair cycle is needed unless the separate final clean verification discovers a new failure.

## Cycle 3

### Result

PASS WITH WARNINGS

A final protection trace found that authority enforcement was constrained in the program but lacked an explicit unauthorized local-validator transaction. The missing negative test was added and passed with the full regression matrix.

### Commands executed

| Command                              | Result             | Notes                                                                                                |
| ------------------------------------ | ------------------ | ---------------------------------------------------------------------------------------------------- |
| `npm clean-install --ignore-scripts` | Pass               | Lockfile-preserving Cycle 3 baseline; 0 vulnerabilities.                                             |
| `npm run check`                      | Pass               | Format, lint, application/SDK/indexer TypeScript, 42 tests, production build, and 10 E2E checks.     |
| `npm run program:fmt`                | Pass               | Rust formatting.                                                                                     |
| `npm run program:lint`               | Pass               | Clippy with warnings denied.                                                                         |
| `npm run program:test`               | Pass               | 16 Rust tests.                                                                                       |
| `npm run program:build`              | Pass with warnings | SBF/IDL build with the same documented toolchain warnings.                                           |
| `npm run program:test:integration`   | Pass               | Unauthorized pause rejection plus the complete accepted/rejected and negative instruction lifecycle. |

### Problems found

1. **Medium test gap:** authority control was enforced by `has_one = authority` and signer constraints, but the integration suite did not explicitly send a configuration update signed by a non-authority wallet.

### Root causes

1. Earlier integration coverage exercised the authorized pause and its claim/verification effects but omitted the negative authority transaction itself.

### Fixes completed

1. Added a local-validator assertion that a funded non-authority signer cannot pause the protocol.
2. Fetched the protocol account after the rejected transaction and asserted that `paused` remained false before the real authority paused it.

### Regressions checked

1. The complete website release gate passed unchanged.
2. Rust format, Clippy, unit tests, SBF/IDL build, and every existing local-validator lifecycle case passed.
3. Authorized pause still succeeds, and paused-protocol claim and verification rejection tests still pass.

### Remaining issues

1. Only the previously documented external environment limitations and low-severity Anchor toolchain warnings remain.

### Files changed

- `tests/mgm_protocol.anchor.mjs`
- `docs/ITERATIVE_AUDIT.md`

### Next cycle focus

- Run the separate final clean verification. Start Cycle 4 only if it discovers a new repository-controlled failure.

# Final Clean Verification

This pass began with a new lockfile-preserving installation and was executed after the last code/test change and after formatting the complete cycle report. No files were changed during the pass.

| Command                              | Result             | Notes                                                                                              |
| ------------------------------------ | ------------------ | -------------------------------------------------------------------------------------------------- |
| `npm clean-install --ignore-scripts` | Pass               | 930 packages; 0 vulnerabilities.                                                                   |
| `npm run format:check`               | Pass               | Executed by `npm run check`.                                                                       |
| `npm run lint`                       | Pass               | Executed by `npm run check`.                                                                       |
| `npm run typecheck`                  | Pass               | Strict application TypeScript.                                                                     |
| `npm run sdk:typecheck`              | Pass               | Strict SDK TypeScript.                                                                             |
| `npm run indexer:typecheck`          | Pass               | Strict indexer TypeScript.                                                                         |
| `npm test`                           | Pass               | 9 files, 42 tests.                                                                                 |
| `npm run build`                      | Pass               | Next.js 16.2.10; 11 production routes. Node emitted the known non-fatal local-storage CLI warning. |
| `npm run test:e2e`                   | Pass               | 10 production-server checks.                                                                       |
| `npm run program:fmt`                | Pass               | Rust formatting.                                                                                   |
| `npm run program:lint`               | Pass               | Clippy with warnings denied.                                                                       |
| `npm run program:test`               | Pass               | 16 Rust tests.                                                                                     |
| `npm run program:build`              | Pass with warnings | SBF and IDL built; known dual-crate/LTO and syscall post-processing warnings.                      |
| `npm run program:test:integration`   | Pass               | Full temporary local-validator lifecycle including unauthorized pause rejection.                   |
| Final artifact/security assertions   | Pass               | 0 production localhost origins, client server-secret names, or tracked sensitive/generated paths.  |

## Overall status

**READY WITH LIMITATIONS**

There are no unresolved Critical or High issues in the locally verified, clearly labeled hackathon demo. Live Devnet, Supabase, wallet-extension, and public-host checks remain external deployment work and must not be represented as completed.

## Audit cycles

| Cycle | Result             | Main focus                                                                                           |
| ----- | ------------------ | ---------------------------------------------------------------------------------------------------- |
| 1     | PASS WITH WARNINGS | Full repository audit, four-width browser QA, metadata-origin repair, and local-validator lifecycle. |
| 2     | PASS WITH WARNINGS | Documentation formatting repair and full regression matrix.                                          |
| 3     | PASS WITH WARNINGS | Explicit unauthorized-authority negative test and full regression matrix.                            |

The loop stopped after three cycles because all repository-controlled checks passed and the remaining work requires unavailable external infrastructure.

## Critical protections

| Protection                          | Result   | Evidence                                                                  |
| ----------------------------------- | -------- | ------------------------------------------------------------------------- |
| Self-verification blocked           | Verified | Rust and local-validator negative tests.                                  |
| Duplicate verification blocked      | Verified | Deterministic verification PDA and local-validator negative test.         |
| Early finalization blocked          | Verified | Threshold rule and local-validator negative test.                         |
| Repeated finalization blocked       | Verified | Finalized-state rule and local-validator negative test.                   |
| Expired claim updates blocked       | Verified | Rust expiry test.                                                         |
| Finalized claim updates blocked     | Verified | Rust finalized-state test.                                                |
| Reputation bounds enforced          | Verified | Checked/clamped rules and accepted/rejected lifecycle tests.              |
| Authority controls enforced         | Verified | Anchor constraints plus explicit unauthorized-pause local-validator test. |
| Account relationships enforced      | Verified | PDA/owner/profile/route constraints and mismatched-profile negative test. |
| Checked arithmetic used             | Verified | Program review, checked operations, bounds tests, and Clippy.             |
| Secrets excluded from client bundle | Verified | Generated client artifact scan and tracked-file scan.                     |

## Functional flows

| Flow                      | Result                   | Scope                                                                                                                         |
| ------------------------- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Browse routes             | Verified                 | Production browser and E2E without a wallet.                                                                                  |
| Route detail              | Verified                 | Direct URL, ordered stops, map, and missing-route 404.                                                                        |
| Connect wallet            | Partially verified       | Provider, discovery UI, disconnected/rejection handling, and browser-only boundary verified; no real extension was available. |
| Initialize profile        | Verified locally         | Real local-validator instruction.                                                                                             |
| Submit claim              | Verified locally         | UI validation plus real local-validator instruction.                                                                          |
| Confirm claim             | Verified locally         | Independent verifier instruction.                                                                                             |
| Challenge claim           | Verified locally         | Three-wallet rejected lifecycle.                                                                                              |
| Finalize accepted claim   | Verified locally         | Account state and reputation assertions.                                                                                      |
| Finalize rejected claim   | Verified locally         | Account state and reputation assertions.                                                                                      |
| Update reputation         | Verified locally         | Submitter and verifier results asserted.                                                                                      |
| Display final route state | Partially verified       | Local UI/demo/index reads and local-validator account state verified; hosted indexing was unavailable.                        |
| Show Devnet Explorer link | Verified by SDK/UI tests | URL is Devnet-scoped; no live transaction signature was available.                                                            |

## Remaining issues

| Severity | Description and impact                                                                                                                                                              | Reproduction                                                                                         | Recommended fix                                                                                                                                     | Blocks demo?                                                             |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Medium   | Supabase migrations, RLS, seed idempotency, and confirmed indexing were not executed. A hosted read/index path could still expose an environment-specific defect.                   | `psql`, Supabase CLI, Docker, and Supabase variables are unavailable.                                | Apply migrations `0001`–`0004` to a disposable project, seed twice, test anonymous write denial, and run the indexer twice.                         | No for labeled fixture demo; yes for claiming hosted Supabase readiness. |
| Medium   | Real wallet, Devnet funding/RPC failures, delayed indexing, and public deployment were not smoke-tested.                                                                            | `NEXT_PUBLIC_MGM_PROGRAM_ID`, Supabase configuration, funded wallets, and hosting target are absent. | Synchronize the external program keypair/public ID, deploy to Devnet, run `npm run verify:devnet`, then follow `docs/TESTING.md` with four wallets. | No for labeled local demo; yes for claiming live-chain readiness.        |
| Low      | Anchor's successful SBF build reports dual-crate/LTO and unknown-syscall post-processing warnings. The local-validator runtime passed, but Devnet is the final compatibility proof. | Run `npm run program:build`.                                                                         | Validate the exact artifact on Devnet; reassess program/test crate separation after the hackathon.                                                  | No.                                                                      |
| Low      | Chromium was the only manual browser; Safari, Firefox, real screen readers, and automated axe tooling were unavailable.                                                             | External browsers/tools are not available in this environment.                                       | Run the accessibility and cross-browser checklist on the public deployment.                                                                         | No.                                                                      |
| Low      | MapLibre and Solana/wallet chunks remain substantial.                                                                                                                               | Inspect `.next/static/chunks` after `npm run build`.                                                 | Measure and route-split further after the event; avoid a risky release-week rewrite.                                                                | No.                                                                      |
| Low      | No Git remote is configured, so the audit branch cannot be pushed here.                                                                                                             | `git remote -v` returns no entries.                                                                  | Add the repository remote and push `release/mvp-audit`.                                                                                             | No for local demo; yes for collaborative review.                         |

## Changes completed

- Prevented production builds without a valid site origin from emitting localhost canonical/social metadata.
- Added a reserved `mgm.invalid` fallback with `noindex, nofollow` for missing or invalid public-site configuration.
- Added focused metadata-origin tests and included `lib` tests in Vitest.
- Documented the production site-origin safety behavior.
- Added an explicit real local-validator rejection test for unauthorized protocol pause attempts and asserted no state mutation.
- Added this three-cycle reliability and final clean-verification record.

## Files changed

- `.env.example`
- `app/layout.tsx`
- `lib/metadata/site.ts`
- `lib/metadata/site.test.ts`
- `vitest.config.ts`
- `tests/mgm_protocol.anchor.mjs`
- `docs/DEPLOYMENT.md`
- `docs/SECURITY.md`
- `docs/ITERATIVE_AUDIT.md`

## Demo readiness checklist

Use local demo mode unless the external Devnet checklist has passed; leave `NEXT_PUBLIC_MGM_PROGRAM_ID` blank and call every mutation a simulation.

1. **0:00–0:25:** open the landing page and state that MGM is community-verified Nepal transit information, demonstration-only, and not an official authority.
2. **0:25–0:50:** open `/explore`, search from `Kalanki` to `Baneshwor`, and show disconnected browsing.
3. **0:50–1:15:** open the matching route and show ordered stops, estimated demo fare, verification history, and the map/accessibility fallback.
4. **1:15–1:40:** open the preselected contribution form, enter a valid fare, review the public payload, and point out the local-demo/no-signature label.
5. **1:40–2:10:** open `/verify`, explain independent wallets, self/duplicate prevention, confirm/challenge controls, and the three-voter threshold.
6. **2:10–2:35:** open `/profile`, show pseudonymous identity/reputation/counters, and distinguish demo records from Devnet Explorer links.
7. **2:35–2:55:** open `/demo` or `/about`; explain Solana truth, Supabase indexing/search, and the off-chain GPS/identity boundary.
8. **2:55–3:00:** close by stating that MGM has no custom token, monetary reward, mainnet payment, or authoritative nationwide data.

## Release recommendation

The branch should be merged only after human review of this report and the staged diff. It is suitable now for a clearly labeled local hackathon demonstration. Do not enable or advertise live Devnet/Supabase mode until every Medium external verification item above is completed and recorded.
