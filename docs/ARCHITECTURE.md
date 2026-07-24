# Architecture

MGM is a website-only Next.js App Router project. Public pages are server-rendered where practical; wallet, MapLibre, transaction, and in-memory demo integrations are isolated in `.web.tsx` client modules.

## Runtime layers

```text
Browser
  ├─ public Next.js pages
  ├─ provider-neutral points, road paths, directions, and editor state
  ├─ optional in-memory current position and bounded foreground guidance state
  ├─ keyless MapLibre/OpenFreeMap display with MGM route overlays
  ├─ Wallet Standard connection, Devnet transactions, and signed messages
  └─ optional, labeled in-memory demo state
        │
Next.js server
  ├─ validated public Supabase reads and local fixture fallback
  ├─ validated OSRM-compatible road-routing boundary and request cache
  ├─ wallet-signature-verified comment/reaction gateway
  └─ confirmed Native Route publication validation
        │
Trusted operator
  └─ confirmed Devnet account indexer with service-role key
        │
Solana Devnet
  └─ Anchor claims and Native Route proposals, verification, finalization, reputation
```

`features/routes` owns audited transit schemas, fixtures, search, formatting, repository reads, and normalized routing domain types. `features/claims` owns the unchanged claim schemas, demo rules, public index reads, and browser chain actions. `features/native-routes` owns route payload validation, fixtures, trust ranking, demo transitions, signed-action messages, and browser Devnet/gateway calls. Provider-neutral props isolate route pages from the browser-only MapLibre implementation. All reusable Solana binary/PDA/instruction logic remains in `packages/mgm-sdk`. The Anchor program is in `programs/mgm_protocol`; versioned SQL is in `supabase/migrations`.

Important route points and rendered paths are separate data. `MapRouteOverlay.points` supplies origin/destination/waypoint/public-stop markers. `MapRouteOverlay.path` is optional and must come from a normalized `RoutePath`. MapLibre never derives a path from marker coordinates and renders only legitimate stored road geometry.

The browser-only routing hook validates ordered points, debounces changes,
aborts superseded requests, ignores stale responses, and calls a provider-neutral
server endpoint. The server may select an approved fixture or a configured
OSRM-compatible provider, validates the response, and caches normalized
results. If routing is unavailable, markers and text remain visible with an
explicit unavailable state and no fabricated straight line.

## Foreground location boundary

`features/location` owns browser-independent location types, validation,
distance rules, stable private errors, and the boolean preference codec.
Browser API access is isolated in `.web.ts` services and hooks. Explore uses a
one-shot position as an optional in-memory origin and starts `watchPosition`
only after the user explicitly starts foreground guidance. Contribute can
request one position as an editable draft origin but never starts a watcher.

Current location is a separate `MapCurrentLocation` input. It never enters
`MapRouteOverlay.points`, the selected community route, route progress data, or
canonical payloads. Temporary access and rejoin legs have distinct overlay
roles and reuse the existing routing boundary without becoming published
geometry. Marker updates can occur immediately, while routing refreshes are
gated by movement and time to limit provider disclosure.

The latest location, previous location, and a small bounded confidence window
exist only in React memory. Stop, Forget, route reset, manual-origin
replacement, guidance completion, and unmount clear the applicable state and
watcher. The sole persisted setting is the boolean
`mgm.location.enabled.v1`; permission state, coordinates, accuracy, movement,
and progress are not stored. Location never affects verification, reputation,
Supabase records, Solana accounts, analytics, logs, cookies, or URL state.

One deliberate conversion is possible in Contribute: if a one-shot origin is
still location-derived at review, the contributor must acknowledge that
publishing will make the editable origin part of public route data. The
existing reviewed publication flow—not the browser location request—performs
that conversion.

Route geometry, stops, descriptions, detailed place references, free-form
notes, comments, reactions, reports, and search stay off-chain. Canonical
Native Route payload version 1 preserves its original ordered coordinate and
behavior contract. Version 2 additionally commits stable point keys and
normalized point guidance. Only the SHA-256 digest, payload version,
travel-mode enum, proposal identity, votes, final state, and reputation effects
go to Solana. Dense OSRM paths, turn instructions, and discussion are excluded
from both canonical payloads. Supabase never overrides final chain state.

Route-wide and point-targeted comments share the signed server mutation path.
A point target must reference a stable point on the same route. Discussion
reactions do not feed route verification, reputation, or trust ranking.

## Write paths

Browser roles have public `SELECT` access only. Hosted comment/reaction mutations require a fresh Ed25519 wallet-signed message. The Next.js route handler verifies the signature, timestamp, and one-use nonce before writing with a server-only service-role key. Final live publication is accepted by the server only after the proposal account, PDA, owner, payload hash, transaction accounts, and confirmed Devnet signature all match. The scheduled indexer independently refreshes confirmed accounts by canonical identity.

Demo actions never call either server write path. They remain in the existing tab-local provider and reset on reload.

The inactive `apps/client`, `packages/shared-types`, and `tests/domain.test.ts` paths predate the website-only architecture. They remain excluded because this newly initialized repository has no history proving safe deletion; they are not built, imported, packaged, or deployed.
