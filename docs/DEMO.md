# Three-minute MGM demo

## Preparation

- Run `npm clean-install`, `npm run check`, and the relevant Anchor checks.
- For a live-chain demo, verify the deployed program with `npm run verify:devnet`, apply migrations through `0006`, seed Supabase, run the indexer, and prepare four browser wallets with Devnet SOL.
- No map account or key is needed. Confirm the browser can reach OpenFreeMap, then demonstrate the attributed road-following MapLibre map honestly.
- If live chain infrastructure is unavailable, leave `NEXT_PUBLIC_MGM_PROGRAM_ID` blank and explicitly say the wallet actions are an in-memory simulation with no signature.

## Script

**0:00–0:35 — Public route access**

Open `/explore` while disconnected. The Satdobato-to-King's College route is the primary selected demo. Show that the line follows mapped roads through Gwarko, Koteshwor, New Baneshwor, and Bijuli Bazar, while numbered markers remain only the important points. Read the distance, time, ordered directions, source attribution, and demo warnings. Switch to walking to demonstrate an honest unavailable state—markers stay visible and no straight line appears.

**0:35–1:05 — Route detail**

Open `/routes/satdobato-kings-college`. Show the same road path and complete text alternative. State that the destination is in Babarmahal and the OSM/OSRM path is demonstration guidance—not live traffic or official transport-authority advice.

**1:05–1:45 — Contribution**

Open `/contribute?mode=native&origin=Satdobato&destination=King%27s%20College%20Nepal`, connect wallet A, and choose a mode. Add, drag, relabel, change pass-through/stop type, reorder, remove, undo, clear, and reset a point. Show the maximum-10 guidance message and debounced status/directions. Emphasize that editing is free and unsigned. Explain contributor points/type/details in the off-chain canonical hash versus dense path/instructions excluded from Solana, then publish once. In local demo mode, explicitly show that no transaction or hosted write exists.

**1:45–2:30 — Verification and finalization**

Open `/verify#native-routes`. Demonstrate that wallet A cannot self-verify. Use independent wallets to confirm or challenge and show one-vote-per-wallet behavior. After three voters and sufficient weight, finalize accepted or rejected. Open the Devnet Explorer link when present; otherwise point out the explicit local-demo label and absence of a signature. Like/dislike a comment and explain that popularity never changes Solana reputation or verified status.

**2:30–3:00 — Reputation and boundaries**

Open `/about` and close with the four layers: OpenFreeMap/OpenStreetMap supplies the free street background; MGM supplies contributor-reviewed important points and context; Solana holds hashes, verification, final state, and reputation; Supabase powers search, points, comments, reactions, and indexing. There is no custom token, reward, MGM fee, live GPS, or official-authority claim.

## Fallbacks

- Wallet unavailable: finish the public browsing story and use the preloaded local claim cards.
- RPC unavailable: do not retry blindly or claim success; switch to the labeled in-memory mode.
- Supabase unavailable: the app automatically shows the three validated transit fixtures and labeled Native Route proposal fixtures.
- OpenFreeMap unavailable: MapLibre switches to the local neutral style. Only legitimate stored road paths are drawn; point-only routes display markers and text without a fabricated line.
- Map/WebGL unavailable: ordered stops and route details remain usable as text; do not call a blank background a successful map.
