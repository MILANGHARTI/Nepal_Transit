# Compatibility matrix

Audit environment on 2026-07-16:

| Tool       | Required                        | Audited locally |
| ---------- | ------------------------------- | --------------- |
| Node.js    | 22.13+                          | 25.6.1          |
| npm        | 10+                             | 11.9.0          |
| Rust/Cargo | stable compatible with lockfile | 1.93.1          |
| Anchor CLI | 0.32.1                          | 0.32.1          |
| Solana CLI | 2.3.0                           | 2.3.0           |

The web stack pins exact versions in `package.json` and `package-lock.json`. A clean npm install, dependency tree check, audit, lint, strict TypeScript checks, Vitest suite, Next production build, and production-server happy path are release gates.

Wallet Adapter uses Wallet Standard discovery. Its optional mobile-adapter dependency graph includes React Native packages, but the MGM source and output remain website-only. One React 19 and one `@solana/web3.js` 1.x implementation are deduplicated in the audited dependency tree.

Anchor 0.32 macro cfg values are explicitly declared/allowed for host Clippy compatibility. The dual `cdylib`/`lib` crate types are retained because the same program crate is built for SBF and host rule tests; Anchor reports that LTO is unavailable for this combination.

No Safari/iOS wallet-extension transaction claim is made without manual device testing. Disconnected browsing and responsive layout are the portable baseline.
