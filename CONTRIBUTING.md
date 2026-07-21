# Contributing to MGM

Thank you for helping improve Nepal's community transit commons. MGM is currently a focused hackathon MVP, so contributions should strengthen reliability, accessibility, documentation, or the existing three-route demonstration rather than expand product scope.

## Before you begin

1. Read [AGENTS.md](AGENTS.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), and [docs/SECURITY.md](docs/SECURITY.md).
2. Search existing issues and open a focused proposal for behavior changes.
3. Never include private keys, seed phrases, wallet keypairs, service-role keys, personal travel history, photographs, or raw GPS traces.

## Development workflow

```bash
npm clean-install
cp .env.example .env.local
npm run dev
```

Use a small branch with a descriptive name. Keep shared rules in testable domain modules, browser integrations in `.web.tsx` files, Solana helpers in `packages/mgm-sdk`, and database changes in versioned migrations.

## Required checks

Run the complete website release gate before opening a pull request:

```bash
npm run check
```

When changing the Anchor program, also run:

```bash
npm run program:fmt
npm run program:lint
npm run program:test
```

Run `npm run program:build` and `npm run program:test:integration` when the pinned Solana and Anchor toolchain is available. Report any check you could not run.

## Pull requests

- Explain the user-visible outcome and the reason for the change.
- Include tests for domain and interface behavior.
- Include screenshots for meaningful interface changes.
- Update affected documentation and `docs/PROGRESS.md` when a milestone changes.
- Keep demo data visibly labeled and browsing usable without a wallet.
- Do not present MGM as an official authority or claim proprietary-map feature parity.

Security vulnerabilities should follow the private reporting guidance in [docs/SECURITY.md](docs/SECURITY.md), not a public issue.
