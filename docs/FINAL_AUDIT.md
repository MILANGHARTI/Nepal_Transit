# MGM MVP final audit

Audit date: 2026-07-16

Audit branch: `release/mvp-audit`

## Phase 0 — Git safety record

- The supplied directory was not a Git repository when the audit began.
- With the user's explicit approval, Git was initialized locally with an unborn `main` branch.
- Original branch: newly initialized, unborn `main`.
- Audit branch: `release/mvp-audit`, created and verified before project files were modified.
- Initial Git status: the complete supplied project tree was pre-existing and untracked. With no history, Git could not distinguish earlier user edits from the supplied baseline. All supplied files were therefore treated as user-owned.
- Remote update: not performed because no Git remote, remote default branch, or base commit existed.
- Generated paths (`node_modules/`, `.next/`, `.anchor/`, `target/`, `.expo/`) and local keypairs are ignored. No files were reset, cleaned, stashed, or discarded.

## Initial baseline

Environment: Node.js `25.6.1`, npm `11.9.0`, Rust/Cargo `1.93.1`, Anchor CLI `0.32.1`, and Solana CLI `2.3.0`.

The npm lockfile identified npm as the package manager. A locked clean install completed with 871 packages and 0 reported npm vulnerabilities. Before remediation, formatting, ESLint, all three strict TypeScript checks, 24 Vitest tests, the Next production build, Rust formatting/check/tests, and `anchor build` passed. Clippy with warnings denied failed because Anchor macro configuration values were reported as unexpected `cfg` values. The initial Anchor checks also emitted toolchain warnings.

High-risk areas identified before editing were the claim hash contract, unsafe JavaScript conversion of on-chain `u64` values, React state updates that could throw, raw chain errors reaching users, silent chain-configuration fallback, incomplete protocol negative coverage, permissive database/indexer validation, and incomplete production/demo documentation. External Supabase, Devnet, wallet, deployment, and Git remote access were not available.

## 1. Overall status

**Ready with documented limitations.**

The website-first, local-demo, and local-validator paths are suitable for a public hackathon demonstration. Live Devnet/Supabase operation remains an operator deployment task and must not be represented as verified until the smoke checks in `docs/TESTING.md` pass.

## 2. Major problems found

- Route hashes had no single byte-level contract across fixtures, SDK, indexer, and database records, risking incorrect route PDAs.
- On-chain `u64` counters could be converted to JavaScript numbers and silently lose precision.
- The demo state provider could throw from a React state updater, producing a render-time crash instead of a controlled failure.
- Unknown wallet/RPC/program errors could expose raw technical text, while invalid program/RPC configuration could degrade ambiguously.
- Protocol pause handling did not block new verifications, and important expiry, repeated-finalization, invalid-input, and account-relationship negatives were missing.
- Indexed account validation and SQL constraints were not strict enough for hashes, addresses, signatures, nonnegative values, or duplicate signatures.
- The route map had no useful runtime fallback when WebGL/map construction failed.
- CI, production E2E coverage, security/deployment documentation, metadata, and the actual three-minute walkthrough were incomplete.
- Legacy Expo/shared-type paths remained in the supplied tree despite the website-only scope. They are excluded from active builds and documented; deletion was not approved because the repository had no history from which to recover them.

## 3. Fixes completed

- Defined a canonical lowercase 64-hex SHA-256 route-hash contract, decoded hashes to 32 bytes before PDA derivation, normalized claim text, and tested fixture hashes.
- Preserved chain counters as decimal strings end to end and rejected unsafe numeric index values.
- Made demo claim/verification mutations return explicit results, moved exception handling outside React updaters, and added safe pending/success/failure UI behavior.
- Added bounded domain error codes/messages, invalid program-ID blocking, Devnet genesis validation for live mode, RPC fallback notices, and duplicate-submit prevention.
- Strengthened Anchor pause, expiry, finalization, relationship, arithmetic, and input rules; expanded Rust and local-validator negative tests; made Clippy pass without weakening constraints.
- Added migration `0004_release_integrity.sql` for hashes, addresses, signatures, ranges, nonnegative values, unique transaction signatures, and obsolete-column cleanup.
- Hardened the confirmed-account indexer with canonical hashes/addresses, exact bigint fare conversion, bounded timestamps, explicit server-only program configuration, and executable-program verification.
- Added a DOM map fallback, safe global error page, social metadata/icon, clearer non-authority/demo notices, and corrected stale demo/about/not-found copy.
- Added frontend tests for route rendering/filtering, disconnected browsing, claim transaction states, verification controls/errors/empty state, profile rendering, and large counters. Added production-server E2E checks for ten URLs, search, detail, and 404 behavior.
- Added CI for Node and Rust checks, exact compatible dependency updates, and current architecture, blockchain, database, security, testing, deployment, and demo documentation.

## 4. Verification results

| Command                                                | Result             | Notes                                                                                                                                                                                |
| ------------------------------------------------------ | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm clean-install --ignore-scripts`                   | Pass               | Lockfile-preserving install; 0 npm vulnerabilities.                                                                                                                                  |
| `npm audit` and `npm audit --omit=dev`                 | Pass               | 0 known vulnerabilities in full and runtime dependency sets.                                                                                                                         |
| `npm run format`                                       | Pass               | Prettier check over active project sources and docs.                                                                                                                                 |
| `npm run lint`                                         | Pass               | ESLint completed without errors.                                                                                                                                                     |
| `npm run typecheck`                                    | Pass               | Next application, strict TypeScript.                                                                                                                                                 |
| `npm run typecheck:sdk`                                | Pass               | Shared Solana SDK.                                                                                                                                                                   |
| `npm run typecheck:indexer`                            | Pass               | Trusted indexer script.                                                                                                                                                              |
| `npm test`                                             | Pass               | 8 files, 38 frontend/domain/SDK tests.                                                                                                                                               |
| `npm run build`                                        | Pass               | Next.js `16.2.10`; 11 production routes including icon and social image. A non-fatal Node local-storage CLI warning was emitted.                                                     |
| `npm run test:e2e`                                     | Pass               | Production server; 10 direct routes plus route search/detail and 404 checks.                                                                                                         |
| `npm run check`                                        | Pass               | Typechecks, tests, production build, and E2E completed as one release gate.                                                                                                          |
| `npm run program:fmt`                                  | Pass               | `cargo fmt --all -- --check`.                                                                                                                                                        |
| `npm run program:lint`                                 | Pass               | `cargo clippy --workspace --all-targets --all-features -- -D warnings`.                                                                                                              |
| `cargo check --workspace --all-targets --all-features` | Pass               | Rust workspace check.                                                                                                                                                                |
| `cargo test --workspace --all-targets --all-features`  | Pass               | 16 Rust tests.                                                                                                                                                                       |
| `anchor build`                                         | Pass with warnings | SBF and IDL built. Anchor/Solana post-processing warned about dual crate types/LTO and reported unknown syscall symbols; the deployed local-validator lifecycle nevertheless passed. |
| `./scripts/run-anchor-integration.sh`                  | Pass               | Real local-validator deployment/instructions, accepted and rejected lifecycles, reputation, and negative cases.                                                                      |
| Seeded Supabase recreation                             | Not run            | `psql`, Supabase CLI, Docker, and a configured project were unavailable. SQL was reviewed statically.                                                                                |
| `npm run verify:devnet`                                | Not run            | No deployed MGM Devnet program ID, operator wallet, or funded Devnet environment was supplied.                                                                                       |
| Public deployment smoke test                           | Not run            | No hosting target, production Supabase configuration, or public program deployment was supplied.                                                                                     |

One sandboxed production check could not bind a local port; the same command passed when run with the required local process permission. This was an execution-environment restriction, not an application failure.

## 5. Solana security review

- **Self-verification prevention:** enforced by account constraints/domain rules and covered by local-validator tests.
- **Duplicate-verification prevention:** deterministic verification PDA plus initialization constraint; negative test passed.
- **Threshold enforcement:** verifier count and bounded weighted outcome are required before finalization; premature finalization test passed.
- **Repeat-finalization prevention:** finalized status is immutable through the instruction path; negative test passed.
- **Expiry/finalized-state enforcement:** new verifications are rejected after expiry or finalization.
- **Pause behavior:** authority pause blocks new claims and verifications; an already eligible claim may still be finalized, as documented.
- **Reputation bounds:** checked arithmetic and explicit minimum/maximum clamping are covered by tests for submitters and verifiers.
- **Account relationships:** PDA seeds, signers, `has_one` relationships, route/claim/profile ownership, and mismatched-profile rejection were reviewed and exercised.
- **Arithmetic safety:** counters, totals, timestamps, and weights use checked/bounded operations; TypeScript does not coerce chain counters to unsafe numbers.
- **Raw data boundary:** route geometry, GPS, photographs, travel history, and identity stay off-chain.
- **Reward replay protection:** not applicable. This website-only MVP contains no reward instruction, vault, custom token, or payment path.

The program ID is consistent across committed `Anchor.toml`, `declare_id!`, and the SDK's local-test constant. The generated `target/deploy` keypair is ignored and is not a configured deployment identity. A real operator must reconcile the deployment keypair/public ID and pass `verify:devnet` before exposing the program ID to the website.

## 6. Website review

- **Responsive layout:** manually checked at desktop and 390 × 844 mobile widths; mobile navigation opens and remains keyboard-addressable.
- **Route search:** all three required Nepal demo routes render; partial filtering and a no-match path are covered.
- **Route detail/map:** ordered stops, fare/status/history content, direct URLs, and missing-route handling passed. MapLibre renders on supported browsers and an accessible route-name fallback handles map/WebGL failure.
- **Wallet connection:** client-only provider, disconnected prompts, button locking, pseudonymous wording, and safe rejection/error behavior were reviewed. A real wallet extension/account switch was not available.
- **Claim submission:** validation, route preselection, pending, simulated confirmation, disconnected, and failure states passed. Live signing was not available.
- **Verification/finalization:** pending cards, confirm/challenge controls, empty/error/disconnected states, and the demo path passed; real instruction behavior passed against local-validator.
- **Profile:** disconnected and demo warnings, profile values, transaction links, and exact large-counter display passed.
- **Error states:** global retry page, 404, missing route, map fallback, repository fallback, and safe chain messages were reviewed.
- **Demo warning:** seeded routes and simulations visibly state that they are demonstration data and that MGM is not an official transportation authority.
- **Accessibility:** semantic labels/headings, keyboard navigation, focus styles, live status/error messages, non-color state labels, and map alternatives were manually reviewed. No automated axe audit was available.
- **Browser console:** no application console errors were observed during the manual page walkthrough.

Performance review found no duplicate active React or Web3.js copies. The largest uncompressed client chunk is MapLibre (about 1.03 MB) and is referenced only by explore/route-map pages. Solana/wallet code contributes additional shared chunks (largest about 335 KB uncompressed). These costs are acceptable for the demo but should be reduced after the event by route-scoped wallet loading and deeper map splitting, with measured regression tests.

## 7. Remaining limitations

- No live Devnet deployment, wallet signature, insufficient-SOL case, RPC outage, confirmation timeout, or delayed live indexing was exercised. Do not enable `NEXT_PUBLIC_MGM_PROGRAM_ID` until the deployment checklist passes.
- The ignored build-generated program keypair does not match the committed local placeholder ID. This does not affect the passing local-validator harness, but the deployment operator must generate/secure the real keypair, synchronize public IDs, deploy, and verify the executable account.
- Supabase migrations, seed, RLS behavior, and indexer synchronization were not executed against PostgreSQL/Supabase because no compatible local tool or project credentials were available.
- No public website was deployed, and production map tiles/RPC/Supabase behavior over the public internet was not tested.
- Anchor's successful SBF build still emits toolchain post-processing warnings about dual crate types/LTO and unknown syscall symbols. The full local-validator lifecycle passed, but Devnet deployment remains the definitive compatibility check.
- Manual browser coverage used the in-app Chromium browser. Safari, Firefox, real tablets, screen readers, and automated accessibility tooling were not available.
- The repository has no remote and began without history. The full supplied project is the first commit baseline, and the audit branch cannot be pushed until a remote is configured.
- Legacy `apps/client`, `packages/shared-types`, a legacy domain test, and one placeholder component remain preserved but excluded from active build/lint/typecheck paths. Remove them only after reviewing the first commit or restoring upstream history.
- `npm outdated` reports only intentionally deferred major upgrades: ESLint 10, TypeScript 7, and Node type definitions 26. npm also reports optional native/WASM transitive packages as extraneous after a clean install/prune; release checks and audits pass.
- Map and wallet bundles are substantial. Further optimization is deferred because it would be a higher-risk architectural change immediately before the demo.

## 8. Changed files

- **Application and UI:** `app/`, `components/`, `features/`, and `lib/`.
- **Solana SDK and program:** `packages/mgm-sdk/`, `programs/mgm_protocol/`, `Anchor.toml`, `Cargo.toml`, and `Cargo.lock`.
- **Database/indexer:** `supabase/`, `scripts/sync-devnet-index.ts`, and Devnet/integration verification scripts.
- **Tests and release tooling:** `test/`, active `tests/`, `vitest.config.ts`, package manifests/lockfile, TypeScript/ESLint/Prettier/PostCSS/Next configuration, and `.github/workflows/ci.yml`.
- **Environment and safety:** `.env.example`, `.gitignore`, and `AGENTS.md`.
- **Documentation:** `README.md`, `ROADMAP.md`, and `docs/` including architecture, blockchain, compatibility, database, demo, deployment, product, progress, protocol, security, testing, and this audit.

Because the directory had no repository history, this first audit commit necessarily records unchanged supplied baseline files alongside the fixes above. Generated output, local environment files, ledgers, and keypairs are excluded.

## 9. Manual demo checklist

Use local demo mode unless the Devnet smoke checklist has already passed. Leave `NEXT_PUBLIC_MGM_PROGRAM_ID` blank and clearly call all mutations simulations.

1. **0:00–0:25 — Landing:** open the production website, point out the community-verification purpose, Nepal focus, and non-authority/demo notice.
2. **0:25–0:50 — Explore:** open **Explore routes**, search `Kalanki`, and show that the three seeded routes are browseable without a wallet.
3. **0:50–1:15 — Route detail:** open **Kalanki to New Baneshwor** and show ordered stops, estimated demo fare, status/history, and map or accessible fallback.
4. **1:15–1:40 — Contribute:** open **Contribute**, keep the selected route, submit a valid fare/status claim, and point out the explicit local-simulation notice. If using verified Devnet mode, connect the wallet and wait for confirmed status before calling it successful.
5. **1:40–2:10 — Verify:** open **Verify**, show the pending claim, confirm/challenge controls, independent-wallet rule, threshold, and the disabled/pending transaction guard.
6. **2:10–2:35 — Profile:** open **Profile** and show the pseudonymous address, reputation, exact counters, and Devnet Explorer history. In local mode, state that this is labeled demo state.
7. **2:35–2:55 — Trust model:** open **Demo/About** and explain that Solana is truth for finalized claims/reputation while Supabase indexes searchable off-chain route data; raw GPS and identity are not on-chain.
8. **2:55–3:00 — Close:** state that routes/fares are demonstration data, MGM is not an official authority, and no token or real-money reward exists.

## 10. Release recommendation

Submit MGM as a labeled hackathon demo. The website, local-validator flow, executable Devnet program, initialized protocol, and three canonical route registrations are verified.

Do not claim a completed live multi-wallet lifecycle, hosted Supabase integration, or public-site release until those remaining checks pass. Add a Git remote and push the review branch without force-pushing or merging it into `main` prematurely.

## 11. Devnet and free-map follow-up — 2026-07-21

- Follow-up branch: `feature/live-road-routing`.
- The branch already contained 43 tracked modifications and 13 untracked paths from the user's road-routing/Native Routes work before this follow-up. Those changes were preserved. This follow-up intentionally overlaps the map, routing, dependency, configuration, and documentation files needed to replace the paid provider; unrelated changes were not discarded, reset, cleaned, or stashed.
- A dedicated deployer wallet and program keypair were created outside the repository with owner-only filesystem permissions. No secret key, mnemonic, or keypair content was printed or copied into the project.
- Public deployer address: `DWHa1PCvQAVZkBujKmJSbWxjm5BRDcSmworS9a95TkPA`.
- Public program ID: `5AXn9TTKMhbtwAMGqLDqWYeQKsqvCynY3CCpL3cVVzPg`. `Anchor.toml`, `declare_id!`, and the SDK constant match this address.
- Google Maps/Places/Routes runtime code and dependencies were removed. MapLibre now loads OpenFreeMap's keyless Liberty vector style and retains a local neutral-style fallback. No map key or billing account is required.
- Browser QA confirmed the OpenFreeMap street labels, attribution, MGM markers, stored route overlay, a 620 × 382 desktop map, a 353 × 382 mobile map, no horizontal overflow at 375 px, and no browser console warnings/errors.
- `npm run check` passed: 23 Vitest files / 95 tests, strict app/SDK/indexer typechecks, production build with 13 routes, and 13 production-server checks.
- Rust formatting, Clippy with warnings denied, Cargo check, all 20 Rust tests, `anchor build`, and the temporary local-validator integration passed. The known Anchor dual-crate/LTO and syscall post-processing warnings remain. The final SBF binary is 422,136 bytes; the reported rent-exempt minimum is 2.93895744 Devnet SOL before deployment overhead.
- The user funded the dedicated deployer with 5 Devnet SOL after the initial faucet limit. Deployment signature `GL7z2w3KhGy6E9WBLnLUfL6sE798wv4TCW87aa2qN5aED8CS6BsZjsjqcVAoXzJC4oH5srBxYZTbsyr8UadTh6G` finalized at slot `477774667`. The executable program has upgrade authority `DWHa1PCvQAVZkBujKmJSbWxjm5BRDcSmworS9a95TkPA`, program-data address `BQji76LhyAd3jc2XmxRXwqn5bHMVCJDuvVWSYsGCcNhw`, and 422,136 bytes of program data. `npm run verify:devnet` passes.
- Protocol initialization signature `4Ceace74SmaMoS8GYZrRuJz1WCNQhyCHX2mJiPcKUxX3ecrvn3BzYDaKBCcEGBBgCoU8X5SbtmvhQvo7PsPgbZRJ` finalized. The protocol PDA is `C7d46r38hEgh6LiVSxGHbyQDLfquh1jTQYGHeu4oquyc`, configured for 3 verifiers, weight 30, a 7-day claim lifetime, and unpaused state.
- Route registration signatures `4nHdNJNeL29tf1U5AqgGNJEaeB1gL3F8ny5GfzvD4iU4hs4ccdk24HYhyFhcpTNVvMNBVbwR7ZnnffA5D7kfgTxJ`, `29FntuKnmSexQCtKhcDsxLK4QvFcbhXk3jzgmgxKLwRU67UJwfKSdVHXx2kZKh6HRupp5Qegm8sLAVZmm7U2UVZx`, and `4F9jkFAvqYK6Wms1X4cieAtxpBD7ziGdTc69Z1gHE5MMZGAu7LEEZAiAncUhgo4SxeNHtPHwPKEEqaTXqnfgye3o` finalized. Their PDAs are `68aWnz1Yb6SsHZD7AgfuPfPz3tKDesHxXfgHtXJPdFLm`, `9Lx3aiBHmLFg29zcf2DmQEVR1QwGC2DWA5H5kSZtDHjo`, and `DEgeDJYmTUubCLRdzGiz9GYc751QWn3cLkG9zZn4ix3j`.
- Rerunning `npm run initialize:devnet` sent no transactions and revalidated the protocol plus all three route hashes/metadata hashes. The deployer retains `2.00923824 SOL`; no unrelated transfer or live test lifecycle used the remaining funds.

## 12. Public release follow-up — 2026-07-21

- Repository: `https://github.com/MILANGHARTI/Nepal_Transit`, public, default branch `main`.
- Production website: `https://nepal-transit.vercel.app` on Vercel project `mgm01/nepal-transit`.
- GitHub repository metadata now includes a release description, production homepage, and focused Nepal/transit/Next.js/Solana/MapLibre topics.
- The README includes real production-build screenshots, architecture, Devnet Explorer evidence, setup, test gates, security/privacy boundaries, and release documentation links.
- Local release verification passed immediately before publishing: formatting, ESLint, strict app/SDK/indexer typechecks, 23 Vitest files with 95 tests, production build, 13 production browser checks, Rustfmt, Clippy with warnings denied, 20 Rust tests, and `npm audit --omit=dev` with zero findings.
- Vercel stores only public site/RPC/program values for the deployed MVP. No wallet keypair, GitHub token, Supabase service-role key, or local environment file was uploaded.
- The native Vercel GitHub App connection was unavailable because the active Vercel account is not linked to the repository owner's GitHub login. Automatic delivery is instead implemented as a least-privilege GitHub Actions workflow triggered only after `main` CI succeeds; its Vercel access values are encrypted repository secrets.
