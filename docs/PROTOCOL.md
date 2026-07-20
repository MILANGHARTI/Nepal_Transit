# MGM Solana protocol

The `mgm_protocol` Anchor program is MGM's trust layer. It is built for Solana Devnet and stores finalized community decisions and pseudonymous reputation. It never stores route geometry, raw GPS, photographs, personal travel history, or identity records.

## Program instructions

| Instruction             | Purpose                                                                         | Who signs                   |
| ----------------------- | ------------------------------------------------------------------------------- | --------------------------- |
| `initialize_protocol`   | Creates the singleton configuration and verification thresholds                 | Initial authority           |
| `set_protocol_paused`   | Pauses or resumes new claim creation and verification                           | Protocol authority          |
| `initialize_profile`    | Creates a pseudonymous contributor profile at 100 reputation                    | Profile wallet              |
| `register_route`        | Registers hashed route and metadata identities                                  | Protocol authority          |
| `create_claim`          | Creates a bounded, typed transportation update                                  | Submitter wallet            |
| `verify_claim`          | Records one confirm or challenge vote and its reputation weight                 | Independent verifier wallet |
| `finalize_claim`        | Finalizes an eligible claim and atomically applies route and reputation changes | Any wallet                  |
| `propose_native_route`  | Creates a versioned Native Route hash/mode proposal without geometry            | Submitter wallet            |
| `verify_native_route`   | Records one independent confirm or challenge on a proposal                      | Independent verifier wallet |
| `finalize_native_route` | Finalizes an eligible proposal and atomically updates reputation                | Any wallet                  |

## PDA seeds

| Account                   | Seeds                                                                    |
| ------------------------- | ------------------------------------------------------------------------ |
| Protocol config           | `protocol`                                                               |
| Contributor profile       | `profile`, wallet public key                                             |
| Route                     | `route`, 32-byte route hash                                              |
| Claim                     | `claim`, route public key, submitter public key, little-endian claim ID  |
| Verification              | `verification`, claim public key, verifier public key                    |
| Native Route proposal     | `native-route-proposal`, submitter public key, little-endian proposal ID |
| Native Route verification | `native-route-verification`, proposal public key, verifier public key    |

The verification PDA makes a second vote by the same wallet fail at account creation. The claim's bounded verification records independently enforce the same rule and provide the exact profile list required for atomic finalization.

Native Route verification uses the same defense in depth and thresholds. A proposal stores only submitter, ID, immutable 32-byte canonical hash, travel-mode enum, payload version, weighted totals, count, pending/accepted/rejected state, creation/expiry timestamps, a maximum-16 record vector, and bump. It stores no labels, Place content, waypoints, geometry, comments, likes, GPS, or travel history.

## Claim model

Claims use typed values for:

- fare changes, stored in paisa
- active, inactive, delayed, or unknown route status
- added or missing stops, represented by an off-chain stop hash
- delay estimates up to 1,440 minutes
- low, moderate, or high crowd levels
- temporary road issues represented by an off-chain issue hash

Every claim also includes a nonzero payload hash for the canonical off-chain record. Claims have an authority-configured lifetime between 60 seconds and 30 days and a hard maximum of 16 independent verifications.

## Verification and finalization

Profiles begin at 100 reputation. Verification weight is:

```text
clamp(reputation, 10, 200)
```

Finalization requires both the configured minimum verifier count and minimum total weight. MGM's initial configuration is intended to use three verifiers and a minimum weight of 30.

```text
confirmation weight > challenge weight  → accepted
challenge weight >= confirmation weight → rejected
```

Anyone may finalize an eligible claim. The transaction must supply each recorded verifier's writable contributor-profile PDA in verification order. The program validates every PDA and wallet relationship before applying changes. Transaction atomicity prevents partial route or reputation updates.

## Reputation

Reputation is clamped between 1 and 1,000 and all counters use checked arithmetic.

| Result         | Submitter | Correct verifier | Incorrect verifier |
| -------------- | --------: | ---------------: | -----------------: |
| Accepted claim |       +10 |               +3 |                 -2 |
| Rejected claim |       -10 |               +3 |                 -2 |

Native Route accepted/rejected outcomes use the same bounded adjustments and counters. Likes/dislikes never reach the program and never affect reputation.

Correct means confirming an accepted claim or challenging a rejected claim. Accepted fare and route-status claims update the route account; other accepted claim types remain in finalized history for off-chain indexing.

## Deployment boundary

Local SBF and IDL artifacts do not prove a Devnet deployment. The claim form, verification/finalization board, live profile reader, and operator indexer are implemented, but chain mode remains disabled without an explicit verified program ID. No private key or deployment keypair belongs in this repository.

When chain mode is disabled, the browser can run a clearly labeled in-memory demonstration of the same voting and reputation rules. It has no signature, resets on reload, and is never synchronized as chain state. When chain mode is enabled, the UI builds instructions only through `packages/mgm-sdk`, verifies Devnet before sending, and waits for confirmed transaction status.

The integration harness deploys to a temporary local validator only. It creates its payer keypair under the operating system's temporary directory and deletes it on exit.
