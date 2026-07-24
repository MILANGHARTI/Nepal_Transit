# MGM MVP product requirements

## Goal

Demonstrate that a Nepal public-transport update can be browsed without an account, submitted by a browser wallet, independently verified, finalized by transparent rules, and reflected in pseudonymous reputation.

## Included

- responsive public Next.js website
- exactly three labeled Kathmandu Valley demonstration routes
- origin/destination filtering, route detail, ordered stops, fare/status/confidence, and map
- Wallet Standard browser connection
- six Zod-validated typed claim categories
- one weighted confirm/challenge per independent wallet
- permissionless finalization after three voters and sufficient weight
- contributor profile and contribution history
- Solana Devnet-only Anchor program and TypeScript SDK
- Supabase public read index with local fixture fallback
- clearly labeled in-memory demo when no program is configured
- optional one-shot current-location origin and explicit foreground Explore
  guidance, with boolean-only preference storage and manual fallbacks

## Excluded

Expo/React Native apps, native releases, background location tracking, retained
location history, location-based verification or reputation, photos on-chain,
real identity, AI, nationwide coverage, a custom token, rewards, mainnet
payments, governance, and advanced anti-fraud systems.

## Success criteria

- Browsing works while disconnected and without environment variables.
- Every demonstration record is visibly labeled and MGM is not presented as an authority.
- Chain mode cannot send outside Devnet or with an invalid/unverified program setup.
- Self votes, duplicate votes, premature/repeated finalization, expired verification, and unsafe arithmetic fail at the program layer.
- Supabase browser access is read-only and service credentials remain server-only.
- Foreground coordinates remain temporary user context and never become route,
  verification, reputation, Supabase, or blockchain data unless a contributor
  explicitly reviews and publishes an editable origin as part of a route.
- Release checks and the three-minute demo are reproducible from repository documentation.
