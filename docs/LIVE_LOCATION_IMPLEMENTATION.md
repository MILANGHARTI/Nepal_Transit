# Foreground live-location implementation

## Status

Modules 0–17 are implemented. The architecture review, browser-independent
location domain, SSR-safe Geolocation/Permissions API services, boolean-only
remembered choice, one-shot and bounded foreground-watch hooks, map
integration, Explore and Contribute flows, ranking, temporary routing,
guidance, progress, off-route recovery, privacy audit, accessibility,
regression coverage, and documentation are complete.

Explore now explains foreground use before its action, requests one position
only from that action (or for a returning enabled user whose browser permission
is already granted), uses the result as the in-memory origin, and retains the
manual-origin fallback. Stop and Forget clear the position from application
memory; only the boolean choice is persisted.

Contribute now offers a one-shot “Use my current location as origin” shortcut.
That point stays editable and temporary in the builder. If it remains directly
derived from geolocation at review, the contributor must separately acknowledge
that deliberate publication will make the origin part of the public community
route. Contribute never starts a foreground watch.

Explore calculates route-start distance in memory from either the current or
manually selected origin. Proximity adds a bounded usefulness bonus and an
explanation on route cards; it is never persisted and cannot override the
verification-first trust signal by itself.

For a selected route, Explore may ask the existing routing abstraction for a
temporary access leg from the current point to the published route start. The
access leg is a distinct dashed overlay and directions panel. When no provider
route is available, MGM retains the markers and straight-line distance but
draws no navigation line. The UI discloses that the configured provider may
receive the current request point and that MGM does not save it.

Foreground guidance now has an explicit pure state machine and browser hook.
The watch begins only after “Start guidance,” drives the separate current
location marker while active, and is cleared by Stop/Pause, location
Stop/Forget, manual-origin replacement, clear search, and component unmount.
The selected community route is never replaced by a guidance transition.

Live marker updates and routing refreshes have separate cadences. Temporary
routing receives a new point only after 35 metres plus 15 seconds, when the
selected route changes, or when the user explicitly asks to update. The existing
routing hook continues to debounce, cancel, ignore stale responses, reuse its
small cache, and keep a previous valid temporary path visible while refreshing.

Progress follows the selected route's ordered contributor points. Each accepted
GPS reading may advance at most one point. The reach threshold is the greater of
35 m and 1.25 times reported accuracy, while readings worse than 120 m cannot
advance progress. The text UI reports the next point, distance, and contributor
note; destination completion stops foreground watching.

Off-route detection compares accurate foreground samples with the selected
community-route polyline (or its ordered points when no geometry exists).
Distance must exceed the greater of 60 m and twice reported accuracy for three
consecutive samples; readings worse than 80 m accuracy cannot add confidence.
MGM then waits for the user to choose: calculate a distinct temporary rejoin
leg, search alternatives while preserving the destination and current origin,
or stop instructions and keep the selected route visible.

## Privacy audit

The production location and navigation paths were scanned and covered by a
source-level regression test. The only browser storage writer imports the
versioned boolean preference and contains no coordinate-shaped fields. Explore
location/navigation code contains no sessionStorage, cookies, IndexedDB,
analytics, coordinate logging, Supabase, Solana, or exact-coordinate URL
construction. The explicit Native Route publication flow remains the only
reviewed exception where an editable origin can deliberately become public
route data.

## Accessibility and responsive verification

Location actions are semantic buttons with at least 44 px height, permission
and accuracy updates use polite status regions, the current marker says “You are
here,” guidance phase/next point are available as text, and off-route choices
are explicit labels rather than color-only controls. Ordered provider directions
use a keyboard-collapsible `details` control.

Rendered local checks covered Explore and Contribute at 375, 768, 1024, and
1440 px. No horizontal document overflow, overflowing main control, or
out-of-viewport Native Route builder was detected. The location actions remained
44 px high, the privacy panel and collapsible directions remained present, and
the browser console reported no errors or warnings. These checks did not grant
real browser location permission or prove real-device GPS behavior.

## Automated coverage

The complete Vitest suite passes 39 files and 179 tests. Location coverage
includes first-visit action gating, granted/prompt/denied/unavailable permission
behavior, boolean-only preference storage, one-shot deduplication, watch
cleanup/stale callbacks, map lifecycle, Explore and Contribute origins,
proximity/trust ordering, honest access-leg fallback, routing refresh gates,
ordered progress, poor accuracy, off-route confidence, three recovery choices,
privacy source scanning, and collapsible guidance. Geolocation, Permissions API,
MapLibre, routing, and timers are mocked; no automated test calls a real GPS or
routing provider.

## Product boundary

Live location is temporary user context—not route data, verification data, or
blockchain data.

MGM may use a one-shot browser position as an Explore origin, may keep a
foreground watch while the user explicitly runs Explore guidance, and may use a
one-shot position as an editable Native Route draft origin. Explore positions
and movement samples must never become published route geometry, verification
evidence, reputation input, Supabase data, Solana data, URL state, analytics,
logs, or browser-stored coordinates.

The only persisted location setting is the boolean preference
`mgm.location.enabled.v1`. A contributor location can become public route data
only after the contributor reviews the editable origin, accepts the disclosure,
and deliberately uses the existing publication flow.

Automated tests enforce these boundaries at the domain, service, hook, map,
Explore, builder, routing, guidance, and source-audit layers. Responsive
browser inspection covers 375, 768, 1024, and 1440 px. Real-device geolocation,
production HTTPS permission behavior, hosted routing, live wallet/Devnet
transactions, and public deployment remain external verification.

## Module 0 pre-implementation review

The following section records the baseline reviewed before implementation. It
is historical evidence, not the current feature state.

### Location

The website did not call the browser Geolocation or Permissions API. Explore
and Contribute required a known location choice, map selection, or manual
coordinates. No current-location marker or foreground watch existed.

### Map architecture

`RouteMap` provided the server-safe wrapper and
`components/maps/route-map.web.tsx` dynamically imports MapLibre without SSR.
`components/maps/maplibre-route-map.web.tsx` initialized the map,
sets route styles, creates route-point markers, fits bounds, and installs edit
handlers in one effect. Its dependency list included route data, so it had to be
split before GPS updates can move a separate current-location marker without
rebuilding community-route layers and markers.

Current-location display was planned as a distinct optional map input, never
inserted into `MapRouteOverlay.points`.

### Routing architecture

`useRoadRouting` validates ordered waypoints and prefers reviewed fixture
guidance. For other valid requests it calls the same-origin `/api/routing`
endpoint through the existing provider abstraction. Requests already use
debouncing, cancellation, request identity, and an in-memory cache. Invalid or
unavailable road guidance produces an honest unavailable state; MGM does not
draw a straight line as navigation.

Temporary access and rejoin requests were planned to reuse this abstraction. Their
overlays, provider disclosures, and lifecycle remain separate from published
community-route geometry.

### Ranking

`rankDiscoverableRoutes` requires matching ordered origin/destination labels,
then scores exact endpoint matches, community verification, freshness,
confirmation ratio, contributor reputation, lightweight engagement, and the
selected sort. Verification has a much larger weight than engagement.
Location proximity was planned as ephemeral metadata that would improve
usefulness without allowing distance or likes to override trust.

### Explore

`components/routes/explore-routes.web.tsx` owns manual origin, destination,
travel mode, sort, route selection, routing, cards, directions, and the map.
The default demo origin/destination are Satdobato and King's College. Location
support must keep browsing and manual-origin selection available without a
wallet or location permission.

### Contribute

The Native Route builder's first step owns editable origin and destination
values. Users can select suggestions, type labels, click the shared map, drag
markers, or enter coordinates. The existing five-step review and wallet-backed
publication flow is the only path that may make an explicitly reviewed origin
public. Contribute was required never to call `watchPosition`.

## Implemented browser-state lifecycle

- First visit: explain the feature and wait for “Use my location.”
- Successful one-shot request: keep the position in React memory and persist
  only the boolean enabled preference.
- Returning visit: auto-request once only when the preference is enabled and
  the browser permission is already `granted`.
- Active guidance: retain the latest and previous accepted samples plus only a
  small bounded off-route confidence window.
- Stop, preference removal, route reset, or unmount: clear location state,
  cancel pending work, and call `clearWatch`.

## Expected external limitations

- Geolocation normally requires HTTPS; localhost behavior is browser-specific.
- Permission recovery is controlled by browser and operating-system settings.
- The Permissions API is not available consistently across browsers.
- Accuracy, altitude, heading, and speed depend on the device and may be null.
- Road guidance can disclose the current request point to the configured
  routing provider. Fixture mode cannot route arbitrary live points.
- Automated tests mock geolocation, permissions, timers, MapLibre, and routing.
  They are not evidence of real-device GPS, production HTTPS, or a
  hosted routing provider.

## Module 0 baseline — 2026-07-24

Branch: `feature/foreground-live-location`, created from commit `4e63d85`
(`document map-first Native Route workflow`).

Pre-existing working-tree changes were preserved and must not enter location
commits:

- modified `app/api/native-routes/actions/route.ts`;
- untracked `lib/server/logger.ts`;
- untracked `lib/server/logger.test.ts`.

| Check                       | Result             | Evidence or limitation                                                                                                                                                    |
| --------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm ci`                    | Pass with warnings | 1,541 packages installed; npm reported existing peer/deprecation warnings and 51 audit findings.                                                                          |
| `npm run format:check`      | Baseline fail      | Existing formatting findings in the modified API file, `components/wallet/wallet-button.web.tsx`, `FORmilangharti.md`, and `providers/WalletProvider.tsx.code-workspace`. |
| `npm run lint`              | Baseline fail      | Existing `react-hooks/set-state-in-effect` finding in `components/wallet/wallet-button.web.tsx`.                                                                          |
| `npm run typecheck`         | Pass               | Strict application TypeScript passed.                                                                                                                                     |
| `npm run sdk:typecheck`     | Pass               | SDK TypeScript passed.                                                                                                                                                    |
| `npm run indexer:typecheck` | Pass               | Indexer TypeScript passed.                                                                                                                                                |
| `npm test`                  | Pass               | 26 files and 117 tests passed.                                                                                                                                            |
| `npm run build`             | Pass               | Next.js production build completed for all application routes.                                                                                                            |
| `npm run test:e2e`          | Pass               | 13 production-server checks passed.                                                                                                                                       |

Feature modules will run focused formatting, lint, typechecks, and tests. The
unrelated baseline findings remain explicitly excluded from feature commits and
must be resolved separately before the repository-wide formatting and lint
gates can be fully green.
