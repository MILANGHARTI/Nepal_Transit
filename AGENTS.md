# AGENTS.md — MGM

## Mission

Build MGM as a website-only Next.js application for community-verified public transportation information in Nepal, backed by an Anchor program on Solana Devnet.

## Current MVP scope

Build only:

- Next.js website
- public route browsing
- exactly three demonstration Nepal routes
- route detail pages
- browser-wallet connection
- claim submission and verification
- simple on-chain reputation
- Supabase route data with a local fixture fallback
- Solana Devnet deployment tooling
- a public website
- a README and a three-minute demo flow

Do not add Expo, React Native, native releases, background GPS, AI, a custom token, rewards, mainnet payments, DAO governance, ZK identity, advanced anti-fraud systems, or nationwide route coverage.

Limited website geolocation is allowed only for:

- an opt-in one-shot current position;
- foreground tracking while Explore guidance is explicitly active;
- a one-shot current position used as an editable Contribute origin shortcut;
- temporary in-memory location state; and
- temporary routing requests required for active guidance.

Still prohibited:

- background location or tracking after the page closes;
- first-visit location collection before a user action;
- location history or stored continuous GPS samples;
- live coordinates in Solana, Supabase, URLs, analytics, logs, cookies, browser storage, or permanent caches;
- geofencing or tracking service workers;
- native mobile tracking; and
- claims that foreground location is anonymous.

Foreground location is optional and temporary. MGM does not store a user’s movement history.

## Non-negotiable rules

1. Live GPS, photographs, route geometry, and personal travel history stay off-chain. A contributor-selected origin becomes public route data only after deliberate review and publication.
2. Solana is the source of truth for finalized claims, verification, and reputation when chain mode is enabled.
3. Supabase stores searchable route data and indexed chain data.
4. Use Solana Devnet only.
5. Never create an MGM token or monetary reward flow.
6. Every seeded route and simulated transaction must be visibly labeled as demo data.
7. Do not describe MGM as an official government or transport-authority service.
8. Browsing must work without a wallet.
9. Never expose private keys, seed phrases, service-role keys, or deployment keypairs.

## Engineering rules

1. TypeScript strict mode is mandatory.
2. Keep browser-only integrations in `.web.tsx` modules.
3. Validate user input with Zod.
4. Put shared domain rules in testable modules, not screen components.
5. Keep all Solana PDA and instruction helpers in `packages/mgm-sdk`.
6. Database changes require versioned migrations.
7. Update `docs/PROGRESS.md` when a milestone changes.

## Before finishing a change

Run the relevant formatting, lint, typecheck, tests, web export, and Anchor checks. Report anything that could not be run.
