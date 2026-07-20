# Three-minute MGM demo

## Preparation

- Run `npm clean-install`, `npm run check`, and the relevant Anchor checks.
- For a live-chain demo, verify the deployed program with `npm run verify:devnet`, apply migration `0005`, seed Supabase, run the indexer, and prepare four browser wallets with Devnet SOL.
- For real Google Maps, prepare a billed browser key restricted to the demo origins and Maps JavaScript API plus Places API (New). Otherwise leave Google disabled and demonstrate the MapLibre fallback honestly.
- If live chain infrastructure is unavailable, leave `NEXT_PUBLIC_MGM_PROGRAM_ID` blank and explicitly say the wallet actions are an in-memory simulation with no signature.

## Script

**0:00–0:35 — Public route access**

Open `/explore` while disconnected. Point out the three audited transit fixtures, clearly labeled Native Route suggestions, travel-mode filters, MGM trust ranking, and no login requirement. Select a card and then a route line to show two-way map synchronization. Search from `Kalanki` to `Baneshwor`.

**0:35–1:05 — Route detail**

Open the Boudha-to-Patan Native Route. Show its optional Google or fallback map, MGM route line, ordered text waypoints, mode/duration/cost, pseudonymous contributor, verification history, and off-chain comments. State that Google does not verify the line and MGM is not an official transport authority.

**1:05–1:45 — Contribution**

Open `/contribute?mode=native`, connect wallet A, choose endpoints and a mode, add/reorder/remove a waypoint, enter duration/cost, and review the payload. Emphasize that waypoint editing is free and unsigned. Explain the off-chain geometry/details versus the on-chain SHA-256 hash, then publish once. In local demo mode, explicitly show that no transaction or hosted write exists.

**1:45–2:30 — Verification and finalization**

Open `/verify#native-routes`. Demonstrate that wallet A cannot self-verify. Use independent wallets to confirm or challenge and show one-vote-per-wallet behavior. After three voters and sufficient weight, finalize accepted or rejected. Open the Devnet Explorer link when present; otherwise point out the explicit local-demo label and absence of a signature. Like/dislike a comment and explain that popularity never changes Solana reputation or verified status.

**2:30–3:00 — Reputation and boundaries**

Open `/about` and close with the four layers: Google optionally supplies streets/search; MGM supplies contributor-reviewed points and context; Solana holds hashes, verification, final state, and reputation; Supabase powers search, geometry, comments, reactions, and indexing. There is no custom token, reward, MGM fee, live GPS, or official-authority claim.

## Fallbacks

- Wallet unavailable: finish the public browsing story and use the preloaded local claim cards.
- RPC unavailable: do not retry blindly or claim success; switch to the labeled in-memory mode.
- Supabase unavailable: the app automatically shows the three validated transit fixtures and labeled Native Route proposal fixtures.
- Google key/loader unavailable: the page explains why and switches to MapLibre.
- Map/WebGL unavailable: ordered stops and route details remain usable as text; do not call a blank background a successful map.
