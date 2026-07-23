# Blockchain integration

MGM uses the `mgm_protocol` Anchor program as the source of truth for claims, independent verifications, final outcomes, and contributor reputation when chain mode is enabled. It targets Solana Devnet only.

## Program and accounts

The program ID must match `declare_id!`, `Anchor.toml`, the SDK fallback constant, the externally secured program keypair's public address, and the deployed Devnet address. The verified Devnet program is `5AXn9TTKMhbtwAMGqLDqWYeQKsqvCynY3CCpL3cVVzPg`; `npm run verify:devnet` confirms its executable account. Anchor's ignored `target/deploy` keypair is disposable build output and is not authoritative.

| Account                   | PDA seeds                                                     | Important ownership relationship                    |
| ------------------------- | ------------------------------------------------------------- | --------------------------------------------------- |
| Protocol                  | `protocol`                                                    | Authority controls registration and pause state.    |
| Profile                   | `profile`, wallet                                             | Stored wallet must match the signer/PDA.            |
| Route                     | `route`, canonical 32-byte route hash                         | Registration requires protocol authority.           |
| Claim                     | `claim`, route, submitter, little-endian claim ID             | Stored route and submitter drive all constraints.   |
| Verification              | `verification`, claim, verifier                               | One account per claim/wallet prevents replay.       |
| Native Route proposal     | `native-route-proposal`, submitter, little-endian proposal ID | Stores immutable hash/mode and bounded trust state. |
| Native Route verification | `native-route-verification`, proposal, verifier               | One account per proposal/wallet prevents replay.    |

The three route hashes in local fixtures and Supabase are lowercase 64-character hex values. The browser and indexer decode these exact bytes before deriving a route PDA; they do not hash the hex string again.

Native Route hashes support canonical payload versions 1 and 2. Version 1
retains its exact published byte contract: normalized labels, ordered
`[longitude, latitude]` coordinates, committed pass-through/stop intent,
six-decimal coordinate rounding, and no UI point IDs or guidance. Version 2
also commits stable point keys and normalized optional point guidance. SHA-256
produces the exact 32 bytes stored in the proposal. Dense routed geometry,
provider instructions, comments, and reactions are never serialized into an
instruction.

## Instruction lifecycle

1. The authority initializes the protocol with 3 minimum verifiers, 30 minimum total weight, and an explicit claim lifetime.
2. The authority registers the three demonstration route hashes and off-chain metadata hashes.
3. A contributor initializes a profile, if absent, and creates a typed claim.
4. Independent wallets initialize profiles, if absent, and submit one confirmation or challenge each.
5. Any signer may finalize after both thresholds are met. Every recorded verifier profile must be provided in order and is validated before atomic updates.

The Native Route lifecycle is parallel rather than disguised as a route-change claim:

1. The contributor initializes a profile if needed and calls `propose_native_route` with proposal ID, 32-byte route hash, bounded travel mode, and supported payload version 1 or 2.
2. Each independent wallet calls `verify_native_route` once with confirm or challenge; the submitter, expired proposals, and final proposals are rejected.
3. Any signer calls `finalize_native_route` after at least three wallets and the configured total weight. More confirmation weight accepts; a tie or more challenge weight rejects.
4. Submitter and every recorded verifier profile are re-derived and updated atomically. Accepted/rejected Native Routes use the same simple `+10/-10` submitter and `+3/-2` verifier reputation rules as claims.

The authority pause blocks new claims and new verifications. Eligible existing claims may still be finalized. Claims reject new verifications after expiry; an already eligible claim may be finalized after expiry. A tie is rejected.

## On-chain and off-chain data

On-chain:

- route and metadata hashes
- typed claim values and canonical payload hash
- submitter and verifier wallet addresses
- verification choices and bounded weights
- accepted/rejected status, route counters, and reputation counters
- Native Route proposal identity, payload version, route hash, travel-mode enum, timestamps, bounded votes, and final state

Off-chain only:

- route geometry and ordered stop coordinates
- raw GPS, photographs, free-form notes, and travel history
- searchable route descriptions
- Native Route labels, Place IDs, ordered points and guidance, travel details, comments, reactions, and reports
- the Supabase read index and optional transaction signatures

There is no token, reward vault, reward claim, or monetary promise in this release.

## Client safety

All PDA derivation, Borsh encoding, account decoding, instruction construction, Explorer URLs, and confirmed-send behavior live in `packages/mgm-sdk`. The browser:

- requires an explicit valid program ID for chain mode
- checks the RPC genesis hash before sending
- checks Devnet SOL, uses preflight, and waits for confirmed status
- never reports success from a signature alone
- converts wallet/RPC failures to bounded user-facing messages
- preserves 64-bit counters as `bigint` or decimal strings

Waypoint editing never builds or sends an instruction. Only final publication, verification, or finalization may request the wallet and normal Devnet network fee. MGM adds no application fee.

See [PROTOCOL.md](PROTOCOL.md) for rule details and [DEPLOYMENT.md](DEPLOYMENT.md) for deployment operations.
