# Three-minute MGM demo

## Preparation

- Run `npm clean-install`, `npm run check`, and the relevant Anchor checks.
- For a live-chain demo, verify the deployed program with `npm run verify:devnet`, seed Supabase, run the indexer, and prepare four browser wallets with Devnet SOL.
- If live chain infrastructure is unavailable, leave `NEXT_PUBLIC_MGM_PROGRAM_ID` blank and explicitly say the wallet actions are an in-memory simulation with no signature.

## Script

**0:00–0:35 — Public route access**

Open `/explore` while disconnected. Point out the demo warning, exactly three Nepal routes, fare/status/confidence, and no login requirement. Search from `Kalanki` to `Baneshwor`.

**0:35–1:05 — Route detail**

Open the result. Show ordered stops, off-chain demo geometry, service notes, and public claim history. State that MGM is not an official transport authority.

**1:05–1:45 — Contribution**

Open `/contribute`, connect wallet A, choose a claim type, enter a bounded value, and review the public payload. Explain that free-form notes, GPS, photos, geometry, and travel history stay off-chain. Sign only if live chain mode is verified.

**1:45–2:30 — Verification and finalization**

Open `/verify`. Demonstrate that wallet A cannot self-verify. Use independent wallets to confirm or challenge and show one-vote-per-wallet behavior. After three voters and sufficient weight, finalize. Open the Devnet Explorer link when present; otherwise point out the explicit local-demo label and absence of a signature.

**2:30–3:00 — Reputation and boundaries**

Open `/profile` and show reputation, counters, and contribution history. Close with: Solana holds the trust record, Supabase powers search/indexing, no custom token or rewards exist, and all public transport records are demonstration data.

## Fallbacks

- Wallet unavailable: finish the public browsing story and use the preloaded local claim cards.
- RPC unavailable: do not retry blindly or claim success; switch to the labeled in-memory mode.
- Supabase unavailable: the app automatically shows the validated three-route fixture fallback.
- Map/WebGL unavailable: ordered stops and route details remain usable through the accessible fallback.
