# Security review and operating policy

## Trust boundaries

- Solana Devnet is authoritative for claims, verifications, finalization, and reputation in chain mode.
- Supabase is a public read index plus off-chain route/search data.
- The browser is untrusted. Client-side disabling is usability only; the program enforces security.
- Local demo state is simulated, tab-local, unsigned, and visibly labeled.
- OpenFreeMap/OpenStreetMap supplies untrusted display data only and has no authority over MGM trust state.
- An OSRM-compatible provider calculates advisory geometry only. It cannot choose contributor points, alter a signed payload, or affect verification.

## Verified protocol protections

- Signer, owner, PDA seed, bump, route/claim, wallet/profile, and authority relationships are constrained.
- A submitter cannot verify their own claim.
- The verification PDA and bounded claim record both prevent duplicate votes.
- Expired, finalized, and over-capacity claims reject verification.
- Finalization requires both independent-wallet count and total-weight thresholds.
- Repeated finalization fails because status is no longer pending.
- Verifier profile PDAs are re-derived and validated before atomic reputation updates.
- Counters use checked arithmetic; reputation is clamped to 1–1,000.
- Claim account serialization is tested at the 16-verification maximum.
- No reward instruction exists, so reward replay is not applicable.

The same protections apply to dedicated Native Route proposals: deterministic proposal/verification PDAs, submitter signer, immutable nonzero hash, version/mode bounds, self/duplicate/expired/final rejection, three-wallet plus weight threshold, repeated-finalization rejection, constrained remaining profiles, checked counters, and reputation clamped to 1–1,000. Rust rules and the temporary-validator integration exercise accepted and rejected outcomes without weakening the existing claims.

## Off-chain write security

Browser Supabase roles are read-only. A hosted comment, reaction, deletion, or
report is accepted only when the server verifies a fresh Ed25519 signature from
the claimed Solana wallet over a versioned canonical message. For comments,
the optional stable point target is part of that signed message and a composite
foreign key proves the point belongs to the same route. A UUID nonce is
consumed once, timestamps expire after five minutes, comments have a
database-enforced cooldown, reaction/report pairs are unique, and a comment
author cannot self-like. Report-threshold comments and mutation nonces are
excluded from public reads. React safely escapes displayed text; Zod and SQL
reject empty, overlong, markup, or `javascript:` comment and guidance content.

Live Native Route publication indexing does not trust a client-supplied signature string. The server verifies Devnet genesis, executable program owner, proposal owner/discriminator/PDA, submitter, payload hash/version/mode, confirmed signature status, and that the transaction contains both the program and proposal accounts before storing chain fields. The scheduled indexer independently reconciles the same account data.

## Secrets

Never commit or expose:

- wallet seed phrases or private keys
- Solana deploy/program keypairs
- Supabase service-role keys
- local `.env` files
- CI/deployment credentials

The repository ignores environment files and `*-keypair.json`. `.env.example` contains names and public defaults only. Run a staged secret scan before every release.

Production metadata uses the configured `NEXT_PUBLIC_SITE_URL`. Missing or invalid values fall back to the reserved `mgm.invalid` origin and disable indexing, preventing accidental localhost canonical links or indexing under an incorrect origin.

## Privacy

Raw GPS, route geometry, photographs, free-form notes, and personal travel
history stay off-chain. Wallet addresses and signed actions are public and
pseudonymous, not anonymous. MGM collects no name, email, phone number,
password, or government identity for the MVP.

Optional location is user initiated and foreground only. The first request is
preceded by an explanation; a returning enabled user is auto-requested only
when browser permission is already `granted`. Explore starts a watcher only
after “Start guidance,” and Stop/Pause, Forget, manual-origin replacement,
route reset, completion, or unmount clears it. Contribute uses only a one-shot
request.

Coordinates, accuracy, movement samples, progress, and permission state remain
in browser memory. They are not written to local/session storage, cookies,
IndexedDB, URL state, analytics, logs, Supabase, or Solana. The only stored
value is the boolean preference `mgm.location.enabled.v1`. The configured
routing provider may receive a current request point only for a temporary
access or rejoin calculation; the interface discloses that boundary. No
background tracking or retained location history exists.

A location-derived Contribute origin can become public route data only after it
is editable, reviewed, separately acknowledged, and deliberately published
through the existing route flow. It never becomes verification evidence,
reputation input, or blockchain location data.

Treat labels, ordered coordinates, pass-through/stop intent, stable point keys,
and version-2 point guidance as contributor-reviewed MGM payload data.
Calculated geometry and directions are separately sourced routing results and
must never be folded into the signature or presented as the local's decision.
Routing provider configuration is server-only; do not place private endpoints
or credentials in a `NEXT_PUBLIC_` variable. The local road fallback is
separately sourced from OpenStreetMap/OSRM and includes ODbL attribution.
OpenFreeMap is used without credentials; do not bulk-download from
OpenStreetMap's public tile servers or assume either public service has a
production SLA.

## Incident response

1. Pause the protocol authority if new claim/verification activity must stop.
2. Disable `NEXT_PUBLIC_MGM_PROGRAM_ID` in the website deployment to turn off chain actions.
3. Rotate any exposed Supabase or hosting credential.
4. Preserve transaction signatures, slots, logs, and deployment versions.
5. Fix and verify on a new branch; do not force-push or rewrite the incident record.

Program upgrades and authority rotation are deployment-authority operations. Store the authority outside this repository, use a dedicated release wallet, and record the deployed program ID and verified source commit in the release report.
