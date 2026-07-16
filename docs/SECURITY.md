# Security review and operating policy

## Trust boundaries

- Solana Devnet is authoritative for claims, verifications, finalization, and reputation in chain mode.
- Supabase is a public read index plus off-chain route/search data.
- The browser is untrusted. Client-side disabling is usability only; the program enforces security.
- Local demo state is simulated, tab-local, unsigned, and visibly labeled.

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

Raw GPS, route geometry, photographs, free-form notes, and personal travel history stay off-chain. Wallet addresses and signed actions are public and pseudonymous, not anonymous. MGM collects no name, email, phone number, password, or government identity for the MVP.

## Incident response

1. Pause the protocol authority if new claim/verification activity must stop.
2. Disable `NEXT_PUBLIC_MGM_PROGRAM_ID` in the website deployment to turn off chain actions.
3. Rotate any exposed Supabase or hosting credential.
4. Preserve transaction signatures, slots, logs, and deployment versions.
5. Fix and verify on a new branch; do not force-push or rewrite the incident record.

Program upgrades and authority rotation are deployment-authority operations. Store the authority outside this repository, use a dedicated release wallet, and record the deployed program ID and verified source commit in the release report.
