# Architecture

MGM is a website-only Next.js App Router project. Public pages are server-rendered where practical; wallet, MapLibre, transaction, and in-memory demo integrations are isolated in `.web.tsx` client modules.

## Runtime layers

```text
Browser
  ├─ public Next.js pages
  ├─ optional Google Maps/Places or MapLibre/OpenStreetMap display
  ├─ Wallet Standard connection, Devnet transactions, and signed messages
  └─ optional, labeled in-memory demo state
        │
Next.js server rendering
  ├─ validated public Supabase reads and local fixture fallback
  ├─ wallet-signature-verified comment/reaction gateway
  └─ confirmed Native Route publication validation
        │
Trusted operator
  └─ confirmed Devnet account indexer with service-role key
        │
Solana Devnet
  └─ Anchor claims and Native Route proposals, verification, finalization, reputation
```

`features/routes` owns audited transit schemas, fixtures, search, formatting, and repository reads. `features/claims` owns the unchanged claim schemas, demo rules, public index reads, and browser chain actions. `features/native-routes` owns route payload validation, fixtures, trust ranking, demo transitions, signed-action messages, and browser Devnet/gateway calls. Provider-neutral props isolate route pages from the `.web.tsx` Google and MapLibre implementations. All reusable Solana binary/PDA/instruction logic remains in `packages/mgm-sdk`. The Anchor program is in `programs/mgm_protocol`; versioned SQL is in `supabase/migrations`.

Route geometry, stops, descriptions, detailed place references, free-form notes, comments, reactions, reports, and search stay off-chain. The canonical Native Route payload uses versioned JSON and ordered `[longitude, latitude]` points; only its SHA-256 digest, travel-mode enum, proposal identity, votes, final state, and reputation effects go to Solana. Supabase never overrides final chain state.

## Write paths

Browser roles have public `SELECT` access only. Hosted comment/reaction mutations require a fresh Ed25519 wallet-signed message. The Next.js route handler verifies the signature, timestamp, and one-use nonce before writing with a server-only service-role key. Final live publication is accepted by the server only after the proposal account, PDA, owner, payload hash, transaction accounts, and confirmed Devnet signature all match. The scheduled indexer independently refreshes confirmed accounts by canonical identity.

Demo actions never call either server write path. They remain in the existing tab-local provider and reset on reload.

The inactive `apps/client`, `packages/shared-types`, and `tests/domain.test.ts` paths predate the website-only architecture. They remain excluded because this newly initialized repository has no history proving safe deletion; they are not built, imported, packaged, or deployed.
