# Architecture

MGM is a website-only Next.js App Router project. Public pages are server-rendered where practical; wallet, MapLibre, transaction, and in-memory demo integrations are isolated in `.web.tsx` client modules.

## Runtime layers

```text
Browser
  ├─ public Next.js pages and MapLibre display
  ├─ Wallet Standard connection and Devnet transactions
  └─ optional, labeled in-memory demo state
        │
Next.js server rendering
  ├─ validated public Supabase reads
  └─ exactly-three-route fixture fallback
        │
Trusted operator
  └─ confirmed Devnet account indexer with service-role key
        │
Solana Devnet
  └─ Anchor claims, verification, finalization, reputation
```

`features/routes` owns route schemas, fixtures, search, formatting, and repository reads. `features/claims` owns input schemas, demo domain rules, public index reads, and browser chain actions. All reusable Solana binary/PDA/instruction logic is in `packages/mgm-sdk`. The Anchor program is in `programs/mgm_protocol`; versioned SQL is in `supabase/migrations`.

Route geometry, stops, descriptions, free-form notes, and search stay off-chain. Solana holds only bounded trust data and hashes. Supabase never overrides final chain state.

The inactive `apps/client`, `packages/shared-types`, and `tests/domain.test.ts` paths predate the website-only architecture. They remain excluded because this newly initialized repository has no history proving safe deletion; they are not built, imported, packaged, or deployed.
