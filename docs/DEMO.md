# Three-minute MGM demo

## Preparation

- Run `npm clean-install`, `npm run check`, and the relevant Anchor checks.
- For a live-chain demo, verify the deployed program with `npm run verify:devnet`, apply migrations through `0009`, seed Supabase, run the indexer, and prepare four browser wallets with Devnet SOL.
- No map account or key is needed. Confirm the browser can reach OpenFreeMap, then demonstrate the attributed road-following MapLibre map honestly.
- If live chain infrastructure is unavailable, leave `NEXT_PUBLIC_MGM_PROGRAM_ID` blank and explicitly say the wallet actions are an in-memory simulation with no signature.
- If demonstrating current location, use HTTPS or a supported localhost secure
  context, grant browser permission intentionally, and confirm the routing
  provider disclosure is accurate for the deployment.

## Script

**0:00–0:35 — Public route access**

Open `/explore` while disconnected. Show that browsing and manual origin work
before granting location. Read the foreground explanation, then optionally use
“Use my location” and point out the distinct current marker, accuracy, route
start distance, and provider disclosure. The Satdobato-to-King's College route
is the primary selected demo. Show that the community line follows mapped
roads through Gwarko, Koteshwor, New Baneshwor, and Bijuli Bazar, while
numbered markers remain only the important points. If available, distinguish
the dashed access leg from the published route. Read the distance, time,
ordered directions, source attribution, and demo warnings. Switch to walking
to demonstrate an honest unavailable state—markers stay visible and no
straight line appears.

**0:35–1:05 — Route detail**

Open `/routes/satdobato-kings-college`. Show the same road path and complete text alternative. State that the destination is in Babarmahal and the OSM/OSRM path is demonstration guidance—not live traffic or official transport-authority advice.

**1:05–1:45 — Contribution**

Open `/contribute?mode=native`. On the shared map, explicitly select the origin
and destination modes, choose and confirm each endpoint, edit their labels, and
show the distinct O/D markers. Choose a travel mode, then add important points
on roads the local actually uses. Drag, relabel, add a point guidance note,
change pass-through/stop type, reorder, remove, undo, clear, and reset. After
each spatial refinement, let MGM recalculate the roads between the chosen
points. Say the controlling rule aloud: MGM does not decide the local's route;
it follows roads between the local's chosen points until the preview matches
their experience. Show the point limit, request status, directions, provenance,
and honest no-line failure behavior. Editing is free and unsigned. Explain
that version 2 hashes stable ordered points, behavior, and guidance, while dense
geometry, provider directions, and comments stay out of Solana. Publish once.
In local demo mode, explicitly show that no transaction or hosted write exists.
Optionally demonstrate the one-shot current-location origin shortcut. Rename or
move the editable origin, then show the extra review acknowledgment required if
it remains location-derived. Say clearly that the browser reading itself is
temporary; only the deliberately reviewed and published origin becomes public
route data.

**1:45–2:30 — Verification and finalization**

Open `/verify#native-routes`. Read the ordered point roles, behavior, local
guidance, route-wide context, travel details, road provenance, payload version,
submitter reputation, and vote history before deciding. Demonstrate that wallet
A cannot self-verify. Use independent wallets to confirm or challenge and show
one-vote-per-wallet behavior. After three voters and sufficient weight,
finalize accepted or rejected. Open the Devnet Explorer link when present;
otherwise point out the explicit local-demo label and absence of a signature.
Add or filter a waypoint-targeted comment and like/dislike it; explain that
discussion popularity never changes Solana reputation, votes, or verified
status.

**2:30–3:00 — Reputation and boundaries**

Open `/about` and close with the four layers:
OpenFreeMap/OpenStreetMap supplies the free street background; MGM supplies
contributor-reviewed important points and context; Solana holds hashes,
verification, final state, and reputation; Supabase powers search, points,
comments, reactions, and indexing. Optional foreground location remains
temporary browser context—not route, verification, Supabase, or blockchain
data. Stop or Forget it. There is no background tracking, retained travel
history, custom token, reward, MGM fee, or official-authority claim.

## Fallbacks

- Wallet unavailable: finish the public browsing story and use the preloaded local claim cards.
- RPC unavailable: do not retry blindly or claim success; switch to the labeled in-memory mode.
- Supabase unavailable: the app automatically shows the three validated transit fixtures and labeled Native Route proposal fixtures.
- OpenFreeMap unavailable: MapLibre switches to the local neutral style. Only legitimate stored road paths are drawn; point-only routes display markers and text without a fabricated line.
- Routing provider unavailable: retain the contributor's ordered points and text, report the failure, and draw no replacement straight line. Do not present a stale or invented path as newly calculated.
- Map/WebGL unavailable: ordered stops and route details remain usable as text; do not call a blank background a successful map.
- Location unavailable or denied: show the recovery instructions, continue with
  the manual origin, and do not repeatedly prompt or imply that browsing
  requires permission.
