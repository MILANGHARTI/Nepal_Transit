# Road-routing implementation

Date: 2026-07-20

Branch: `feature/live-road-routing`

## Outcome and scope boundary

MGM now renders a polyline only when it has a separately validated road path. Ordered stops and contributor waypoints remain important markers and routing inputs, but they can never be silently promoted into navigation geometry. The map is now MapLibre with OpenFreeMap's keyless Liberty vector style, and road guidance uses a documented OpenStreetMap/OSRM fixture only where one exists.

This milestone did not request location permission, call
`navigator.geolocation`, watch a device position, add follow mode, or store
location history. That was the active boundary on 2026-07-20. The later
foreground-location milestone reuses this routing architecture for temporary
access and rejoin legs while continuing to prohibit background tracking and
location persistence.

## Root cause

The old shared map contract exposed only `MapRouteOverlay.points`. Both providers therefore treated the marker list as line geometry:

- `google-route-map.web.tsx` mapped `route.points` directly into a Google `Polyline` path.
- `maplibre-route-map.web.tsx` mapped the same points directly into a GeoJSON `LineString`.
- Explore, route detail, Native Route detail, verification, and the editor all passed stops or contributor points through that contract.

The providers were behaving consistently with the contract, but the contract conflated two different concepts: important points and the navigable path between them. Connecting sparse stops creates straight chords that can cross buildings, rivers, and unrelated streets. Changing stroke styling or map providers cannot repair that data-model error.

## Architecture

The shared contract now separates:

- `points`: origin, destination, public stops, and contributor waypoints used for numbered markers and text alternatives;
- `path`: dense road-following coordinates returned by a routing provider or a legitimate stored fixture;
- `pathSource`: provenance metadata used to enforce display and storage policy; current paths use `fixture-osrm`.

Provider-neutral routing types live in `features/routes/routing/routing-types.ts`: `RoutingWaypoint`, `RoutePath`, `RouteLeg`, `RouteStep`, `RouteBounds`, travel modes, waypoint behavior, and routing status. No map-library object enters a fixture, Supabase model, or Solana payload.

`use-road-routing.web.tsx` requires valid origin and destination points, uses a compatible stored road fixture when available, and otherwise returns an explicit unavailable state with no line. It makes no paid map, places, or directions request.

MapLibre renders current `fixture-osrm` paths over OpenFreeMap. It deliberately refuses legacy transient provider content, so externally generated route content cannot be copied into permanent storage by this display path.

## Satdobato → King's College Nepal demonstration

The third approved transit fixture is now `satdobato-kings-college`, preserving the repository rule of exactly three demo transit routes. Its important points are:

1. Satdobato
2. Gwarko — pass-through
3. Koteshwor — pass-through
4. New Baneshwor — pass-through
5. Bijuli Bazar — pass-through
6. King's College Nepal, Babarmahal

The fallback contains an 18-point road-snapped path derived from OpenStreetMap road data through the public OSRM demonstration router on 2026-07-20, then simplified for the local demo. It is attributed to OpenStreetMap contributors under ODbL, is not a stored Google response, is not live traffic guidance, and is not an official operator route.

The public King's College contact information places the destination in Babarmahal (plus code `M8QH+J5`). The legacy provider-specific ID fields remain `null`/`false`; MGM does not invent an identifier and uses the reviewed demo coordinates.

The default road mode is car. Walking and bicycle paths are unavailable because the stored fallback is vehicle-specific. Nepal two-wheeler coverage was not assumed; motorbike mode displays the driving-road path with the required approximation warning.

## Native Route editor

The existing five-step flow now routes through the ordered contributor points instead of drawing point-to-point chords. It supports:

- map add and drag hooks;
- up to 10 intermediate guidance points (12 total including endpoints);
- approximate address/label and validated coordinates;
- pass-through or stop designation;
- remove, move earlier/later, undo, clear, and reset-to-endpoints;
- accessible routing status, distance, time, warnings, and ordered text steps;
- a final preview while keeping all editing unsigned and free.

Migration `0006_road_routing.sql` adds `waypoint_behavior` and tightens the database point limit. Waypoint behavior is included in the canonical version-1 payload hash. Dense provider paths and detailed instructions are not included in the canonical payload and never go to Solana.

## Map service and cost controls

The runtime style is `https://tiles.openfreemap.org/styles/liberty`. It is keyless and free to access. MGM does not bulk-download OpenStreetMap's community-hosted tiles; the browser requests only the vector tiles needed for the current view. Production operators should monitor availability and can self-host a licensed OpenStreetMap extract later if a dedicated SLA becomes necessary.

## Verification status

The pre-change baseline passed formatting, lint, all TypeScript/SDK/indexer checks, 42 tests on `release/mvp-audit`, production build, 10 production E2E checks, Anchor check/build, 16 Rust tests, and the temporary-validator integration. A stale `.next/types` reference caused the first baseline app typecheck after switching branches; rebuilding refreshed generated types and the rerun passed.

Current feature tests cover the OpenFreeMap style, mode normalization, path bounds, safe instruction normalization, the Satdobato fixture, incompatible fallback rejection, no marker-to-line conversion, legacy-provider content separation, explicit routing failure, the 10-waypoint limit, point behavior, clear/reset, migration rules, and canonical hashing. Automated tests make no billable map calls.

The final command matrix and responsive browser results are recorded in `docs/PROGRESS.md` after final verification.

## External limitations

- The public OpenFreeMap service has no MGM-controlled SLA; a local neutral-style fallback preserves points and overlays if it is unavailable.
- This milestone predates foreground location. The current implementation adds
  opt-in foreground location under the stricter temporary-context boundary
  documented in `docs/LIVE_LOCATION_IMPLEMENTATION.md`.
- Hosted Supabase, a deployed Devnet program, real wallet extensions, production HTTPS, and public deployment remain operator checks.
