# Blockchain integration

MGM uses the `mgm_protocol` Anchor program as the source of truth for claims, independent verifications, final outcomes, and contributor reputation when chain mode is enabled. It targets Solana Devnet only.

## Program and accounts

The program ID must match `declare_id!`, `Anchor.toml`, the SDK fallback constant, the externally secured program keypair's public address, and the deployed Devnet address. The committed ID is a local development placeholder. Anchor's ignored `target/deploy` keypair is disposable build output and is not authoritative. Follow the synchronization step in `DEPLOYMENT.md` and do not expose any address as a live deployment unless `npm run verify:devnet` confirms an executable account there.

| Account      | PDA seeds                                         | Important ownership relationship                  |
| ------------ | ------------------------------------------------- | ------------------------------------------------- |
| Protocol     | `protocol`                                        | Authority controls registration and pause state.  |
| Profile      | `profile`, wallet                                 | Stored wallet must match the signer/PDA.          |
| Route        | `route`, canonical 32-byte route hash             | Registration requires protocol authority.         |
| Claim        | `claim`, route, submitter, little-endian claim ID | Stored route and submitter drive all constraints. |
| Verification | `verification`, claim, verifier                   | One account per claim/wallet prevents replay.     |

The three route hashes in local fixtures and Supabase are lowercase 64-character hex values. The browser and indexer decode these exact bytes before deriving a route PDA; they do not hash the hex string again.

## Instruction lifecycle

1. The authority initializes the protocol with 3 minimum verifiers, 30 minimum total weight, and an explicit claim lifetime.
2. The authority registers the three demonstration route hashes and off-chain metadata hashes.
3. A contributor initializes a profile, if absent, and creates a typed claim.
4. Independent wallets initialize profiles, if absent, and submit one confirmation or challenge each.
5. Any signer may finalize after both thresholds are met. Every recorded verifier profile must be provided in order and is validated before atomic updates.

The authority pause blocks new claims and new verifications. Eligible existing claims may still be finalized. Claims reject new verifications after expiry; an already eligible claim may be finalized after expiry. A tie is rejected.

## On-chain and off-chain data

On-chain:

- route and metadata hashes
- typed claim values and canonical payload hash
- submitter and verifier wallet addresses
- verification choices and bounded weights
- accepted/rejected status, route counters, and reputation counters

Off-chain only:

- route geometry and ordered stop coordinates
- raw GPS, photographs, free-form notes, and travel history
- searchable route descriptions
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

See [PROTOCOL.md](PROTOCOL.md) for rule details and [DEPLOYMENT.md](DEPLOYMENT.md) for deployment operations.
