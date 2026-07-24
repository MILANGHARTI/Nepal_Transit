"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  LocationSelectorWeb,
  type SelectedLocation,
} from "@/components/maps/location-selector.web";
import { RouteDirectionsPanel } from "@/components/maps/route-directions-panel";
import { RouteMap } from "@/components/maps/route-map";
import type {
  MapCurrentLocation,
  MapRouteOverlay,
} from "@/components/maps/map-types";
import { DemoDataWarning } from "@/components/ui/demo-data-warning";
import { LocationPrivacyPanel } from "@/components/location/location-privacy-panel";
import { useNativeRouteDemo } from "@/components/providers/native-route-demo-provider.web";
import {
  nativeRouteToDiscoverable,
  nativeRouteSortLabels,
  travelModeLabels,
  type DiscoverableRoute,
} from "@/features/native-routes/model";
import { rankDiscoverableRoutes } from "@/features/native-routes/ranking";
import { useRoadRouting } from "@/features/routes/routing/use-road-routing.web";
import {
  routingTravelModeSchema,
  type RoutePath,
  type RoutingTravelMode,
} from "@/features/routes/routing/routing-types";
import {
  nativeRouteSortSchema,
  travelModeSchema,
  type NativeRouteSort,
  type TravelMode,
} from "@/features/native-routes/schema";
import { getGeolocationPermissionState } from "@/features/location/geolocation-permission.web";
import type {
  CurrentLocation,
  LocationPermissionState,
} from "@/features/location/location-types";
import { formatLocationDistance } from "@/features/location/location-distance";
import { useCurrentLocation } from "@/features/location/use-current-location.web";
import { useLocationPreference } from "@/features/location/use-location-preference.web";
import { useRouteGuidance } from "@/features/navigation/use-route-guidance.web";

import { DiscoveryRouteCardWeb } from "./discovery-route-card.web";

const emptyLocation: SelectedLocation = {
  label: "",
  placeId: null,
  coordinates: null,
};

function routeOverlay(
  route: DiscoverableRoute,
  roadGuidance: RoutePath | null,
): MapRouteOverlay {
  return {
    id: route.id,
    name: `${route.origin} to ${route.destination}`,
    color: route.color,
    points: route.points,
    path: roadGuidance?.path ?? null,
    pathSource: roadGuidance?.provider ?? null,
    isCommunityRoute: route.kind === "native",
  };
}

export function temporaryAccessOverlay(
  selectedRouteId: string,
  roadGuidance: RoutePath,
): MapRouteOverlay {
  return {
    id: `access:${selectedRouteId}`,
    name: "Temporary path to route start",
    color: "#176BDA",
    points: [],
    path: roadGuidance.path,
    pathSource: roadGuidance.provider,
    isCommunityRoute: false,
    role: "access-leg",
  };
}

export function temporaryRejoinOverlay(
  selectedRouteId: string,
  roadGuidance: RoutePath,
): MapRouteOverlay {
  return {
    id: `rejoin:${selectedRouteId}`,
    name: "Temporary path to rejoin route",
    color: "#7C3AED",
    points: [],
    path: roadGuidance.path,
    pathSource: roadGuidance.provider,
    isCommunityRoute: false,
    role: "rejoin-leg",
  };
}

function mapCurrentLocation(
  location: CurrentLocation | null,
): MapCurrentLocation | null {
  if (!location) return null;
  return {
    coordinates: location.coordinates,
    accuracyMeters: location.accuracyMeters,
    headingDegrees: location.headingDegrees,
    capturedAt: location.capturedAt,
    lowAccuracy: location.accuracyMeters > 100,
    label: "You are here",
  };
}

export function ExploreRoutesWeb({
  routes,
  initialOrigin,
  initialDestination,
  dataSource,
  notices,
  useLocalNativeState,
}: {
  routes: DiscoverableRoute[];
  initialOrigin: string;
  initialDestination: string;
  dataSource: string;
  notices: string[];
  useLocalNativeState: boolean;
}) {
  const demo = useNativeRouteDemo();
  const availableRoutes = useMemo(() => {
    if (!useLocalNativeState) return routes;
    const merged = new Map(routes.map((route) => [route.id, route]));
    demo.routes
      .filter((route) => ["pending", "verified"].includes(route.status))
      .forEach((route) => {
        const discoverable = nativeRouteToDiscoverable(route);
        merged.set(discoverable.id, discoverable);
      });
    return [...merged.values()];
  }, [demo.routes, routes, useLocalNativeState]);
  const locationOptions = useMemo(() => {
    const options = new Map<
      string,
      {
        id: string;
        label: string;
        placeId: null;
        coordinates: DiscoverableRoute["points"][number]["coordinates"];
      }
    >();
    availableRoutes.forEach((route) => {
      route.points.forEach((point) => {
        const key = point.label.toLocaleLowerCase("en");
        if (!options.has(key)) {
          options.set(key, {
            id: point.id,
            label: point.label,
            placeId: null,
            coordinates: point.coordinates,
          });
        }
      });
    });
    return [...options.values()].sort((left, right) =>
      left.label.localeCompare(right.label),
    );
  }, [availableRoutes]);

  const selectedForLabel = useCallback(
    (label: string): SelectedLocation => {
      const match = locationOptions.find(
        (option) =>
          option.label.toLocaleLowerCase("en") ===
          label.trim().toLocaleLowerCase("en"),
      );
      return match
        ? {
            label: match.label,
            placeId: null,
            coordinates: match.coordinates,
          }
        : { ...emptyLocation, label };
    },
    [locationOptions],
  );

  const [origin, setOrigin] = useState<SelectedLocation>(() =>
    selectedForLabel(initialOrigin),
  );
  const [destination, setDestination] = useState<SelectedLocation>(() =>
    selectedForLabel(initialDestination),
  );
  const currentLocation = useCurrentLocation();
  const locationPreference = useLocationPreference();
  const [rememberedPermission, setRememberedPermission] =
    useState<LocationPermissionState>("unavailable");
  const [followCurrentLocation, setFollowCurrentLocation] = useState(false);
  const autoLocationAttemptedRef = useRef(false);

  const applyLocationAsOrigin = useCallback((location: CurrentLocation) => {
    setOrigin({
      label: "Current location",
      placeId: null,
      coordinates: location.coordinates,
    });
    setFollowCurrentLocation(true);
  }, []);

  useEffect(() => {
    if (!locationPreference.enabled || autoLocationAttemptedRef.current) return;
    autoLocationAttemptedRef.current = true;
    let active = true;
    void getGeolocationPermissionState().then(async (permission) => {
      if (!active) return;
      setRememberedPermission(permission);
      if (permission !== "granted") return;
      const location = await currentLocation.request();
      if (active && location) applyLocationAsOrigin(location);
    });
    return () => {
      active = false;
    };
  }, [applyLocationAsOrigin, currentLocation, locationPreference.enabled]);

  const requestLocation = useCallback(async () => {
    const location = await currentLocation.request();
    if (!location) return;
    setRememberedPermission("granted");
    locationPreference.enable();
    applyLocationAsOrigin(location);
  }, [applyLocationAsOrigin, currentLocation, locationPreference]);

  const [travelMode, setTravelMode] = useState<TravelMode | "all">("all");
  const [guidanceMode, setGuidanceMode] = useState<RoutingTravelMode>("car");
  const [sort, setSort] = useState<NativeRouteSort>("most-trusted");
  const ranked = useMemo(
    () =>
      rankDiscoverableRoutes(availableRoutes, {
        origin: origin.label === "Current location" ? "" : origin.label,
        destination: destination.label,
        travelMode,
        sort,
        originCoordinates: origin.coordinates,
      }),
    [
      availableRoutes,
      destination.label,
      origin.coordinates,
      origin.label,
      sort,
      travelMode,
    ],
  );
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(
    () =>
      ranked.find((entry) => entry.route.id.includes("satdobato-kings-college"))
        ?.route.id ??
      ranked[0]?.route.id ??
      null,
  );

  const selected =
    ranked.find((entry) => entry.route.id === selectedRouteId)?.route ??
    ranked[0]?.route ??
    null;
  const routingPoints = useMemo(
    () =>
      selected?.points.map((point, index, points) => ({
        ...point,
        placeId: null,
        behavior:
          point.behavior ??
          (index === 0 || index === points.length - 1
            ? "stop"
            : "pass-through"),
        kind:
          point.kind ??
          (index === 0
            ? "origin"
            : index === points.length - 1
              ? "destination"
              : "waypoint"),
      })) ?? [],
    [selected],
  );
  const guidance = useRouteGuidance({
    initialLocation: currentLocation.location,
    routeId: selected?.id ?? "no-selected-route",
    points: routingPoints,
    routePath:
      selected?.roadGuidance?.path ??
      routingPoints.map((point) => point.coordinates),
  });
  const stopUsingLocation = useCallback(() => {
    guidance.stop();
    locationPreference.disable();
    currentLocation.clear();
    setRememberedPermission("unavailable");
    setOrigin(emptyLocation);
    setFollowCurrentLocation(false);
  }, [currentLocation, guidance, locationPreference]);
  const chooseManualOrigin = useCallback(
    (value: SelectedLocation) => {
      guidance.stop();
      currentLocation.clear();
      setRememberedPermission("unavailable");
      setFollowCurrentLocation(false);
      setOrigin(value);
    },
    [currentLocation, guidance],
  );
  const routing = useRoadRouting({
    routeId: selected?.id ?? "no-selected-route",
    points: routingPoints,
    mode: guidanceMode,
    storedPath: selected?.roadGuidance ?? null,
  });
  const accessPoints = useMemo(() => {
    const location = guidance.routingLocation;
    const routeStart = selected?.points[0];
    if (!location || !routeStart) return [];
    return [
      {
        id: "current-location-access-origin",
        label: "Current location",
        coordinates: location.coordinates,
        placeId: null,
        behavior: "stop" as const,
        kind: "origin" as const,
      },
      {
        id: `access-start-${routeStart.id}`,
        label: routeStart.label,
        coordinates: routeStart.coordinates,
        placeId: null,
        behavior: "stop" as const,
        kind: "destination" as const,
      },
    ];
  }, [guidance.routingLocation, selected]);
  const accessRouting = useRoadRouting({
    routeId: `access:${selected?.id ?? "no-selected-route"}`,
    points: accessPoints,
    mode: guidanceMode,
    storedPath: null,
  });
  const rejoinPoints = useMemo(() => {
    const location = guidance.routingLocation;
    const target =
      guidance.rejoinPointIndex === null
        ? null
        : selected?.points[guidance.rejoinPointIndex];
    if (!location || !target) return [];
    return [
      {
        id: "current-location-rejoin-origin",
        label: "Current location",
        coordinates: location.coordinates,
        placeId: null,
        behavior: "stop" as const,
        kind: "origin" as const,
      },
      {
        id: `rejoin-target-${target.id}`,
        label: target.label,
        coordinates: target.coordinates,
        placeId: null,
        behavior: "stop" as const,
        kind: "destination" as const,
      },
    ];
  }, [guidance.rejoinPointIndex, guidance.routingLocation, selected?.points]);
  const rejoinRouting = useRoadRouting({
    routeId: `rejoin:${selected?.id ?? "no-selected-route"}`,
    points: rejoinPoints,
    mode: guidanceMode,
    storedPath: null,
  });
  const communityOverlays = ranked.map((entry) =>
    routeOverlay(
      entry.route,
      entry.route.id === selected?.id
        ? routing.path
        : (entry.route.roadGuidance ?? null),
    ),
  );
  const overlays = [
    ...communityOverlays,
    ...(selected && accessRouting.path
      ? [temporaryAccessOverlay(selected.id, accessRouting.path)]
      : []),
    ...(selected && rejoinRouting.path
      ? [temporaryRejoinOverlay(selected.id, rejoinRouting.path)]
      : []),
  ];
  const selectedRanking = ranked.find(
    (entry) => entry.route.id === selected?.id,
  );
  const nativeRouteHref = `/contribute?mode=native&origin=${encodeURIComponent(origin.label)}&destination=${encodeURIComponent(destination.label)}`;

  return (
    <>
      <section className="border-b border-[var(--line)] bg-[var(--surface-strong)]">
        <div className="page-shell py-12 sm:py-16">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <p className="eyebrow">Route explorer</p>
              <h1 className="display-type mt-5 text-5xl font-bold sm:text-6xl">
                Find the route the community trusts.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-7 text-[var(--ink-soft)]">
                Search demonstration transit and Native Routes across the
                Kathmandu Valley. Browsing needs no wallet or personal account.
              </p>
            </div>
            <p className="text-sm font-bold text-[var(--ink-soft)]">
              Data source: {dataSource}
            </p>
          </div>

          <div className="mt-9 rounded-2xl border border-[var(--line)] bg-[var(--canvas)] p-4 sm:p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <LocationSelectorWeb
                label="Origin"
                name="origin"
                value={origin}
                options={locationOptions}
                placeholder="e.g. Ratnapark"
                onChange={chooseManualOrigin}
              />
              <LocationSelectorWeb
                label="Destination"
                name="destination"
                value={destination}
                options={locationOptions}
                placeholder="e.g. Koteshwor"
                onChange={setDestination}
              />
            </div>

            <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-4">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-black">Find routes from where you are</h2>
                  <p className="mt-1 max-w-2xl text-sm leading-6 text-[var(--ink-soft)]">
                    Allow MGM to use your location while this page is open. MGM
                    does not save your movement history.
                  </p>
                </div>
                {currentLocation.status !== "ready" &&
                currentLocation.status !== "denied" &&
                rememberedPermission !== "denied" ? (
                  <button
                    type="button"
                    disabled={currentLocation.status === "loading"}
                    onClick={() => void requestLocation()}
                    className="min-h-11 shrink-0 rounded-lg bg-[var(--navy)] px-4 text-sm font-black text-white disabled:opacity-50"
                  >
                    {currentLocation.status === "loading"
                      ? "Finding your location…"
                      : "Use my location"}
                  </button>
                ) : null}
              </div>

              <div role="status" aria-live="polite">
                {currentLocation.status === "loading" ? (
                  <p className="mt-3 text-sm font-bold text-[var(--navy)]">
                    Requesting your current location…
                  </p>
                ) : null}
                {currentLocation.status === "ready" &&
                currentLocation.location ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                    <p>
                      <strong>Current location</strong> · Accuracy:
                      approximately{" "}
                      {Math.round(currentLocation.location.accuracyMeters)} m
                    </p>
                    {currentLocation.location.accuracyMeters > 100 ? (
                      <button
                        type="button"
                        onClick={() => void currentLocation.retry()}
                        className="min-h-11 rounded-lg border border-blue-300 bg-white px-3 text-xs font-black"
                      >
                        Retry for better accuracy
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => {
                        guidance.stop();
                        currentLocation.clear();
                        setRememberedPermission("unavailable");
                        setOrigin(emptyLocation);
                        setFollowCurrentLocation(false);
                      }}
                      className="min-h-11 rounded-lg border border-blue-300 bg-white px-3 text-xs font-black"
                    >
                      Change origin
                    </button>
                    <button
                      type="button"
                      onClick={stopUsingLocation}
                      className="min-h-11 rounded-lg border border-blue-300 bg-white px-3 text-xs font-black"
                    >
                      Stop using my location
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        guidance.stop();
                        locationPreference.forget();
                        currentLocation.clear();
                        setRememberedPermission("unavailable");
                        setOrigin(emptyLocation);
                        setFollowCurrentLocation(false);
                      }}
                      className="min-h-11 rounded-lg px-3 text-xs font-black text-[var(--crimson-dark)]"
                    >
                      Forget location preference
                    </button>
                  </div>
                ) : null}
                {currentLocation.error ? (
                  <p className="mt-3 text-sm font-bold text-[var(--crimson-dark)]">
                    {currentLocation.error}
                  </p>
                ) : null}
                {!currentLocation.error && rememberedPermission === "denied" ? (
                  <p className="mt-3 text-sm font-bold text-[var(--crimson-dark)]">
                    Location access is blocked. You can choose an origin
                    manually or enable location in your browser settings.
                  </p>
                ) : null}
              </div>
            </div>
            <div className="mt-3">
              <LocationPrivacyPanel />
            </div>

            <fieldset className="mt-5">
              <legend className="text-xs font-black tracking-[0.08em] text-[var(--ink-soft)] uppercase">
                Travel mode
              </legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {(["all", ...travelModeSchema.options] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={travelMode === mode}
                    onClick={() => setTravelMode(mode)}
                    className={`min-h-10 rounded-full border px-3 text-xs font-black ${
                      travelMode === mode
                        ? "border-[var(--navy)] bg-[var(--navy)] text-white"
                        : "border-[var(--line)] bg-white hover:border-[var(--navy)]"
                    }`}
                  >
                    {mode === "all" ? "All" : travelModeLabels[mode]}
                  </button>
                ))}
              </div>
            </fieldset>

            <label className="mt-5 block max-w-xs text-xs font-black tracking-[0.08em] text-[var(--ink-soft)] uppercase">
              Sort results
              <select
                value={sort}
                onChange={(event) =>
                  setSort(nativeRouteSortSchema.parse(event.target.value))
                }
                className="mt-2 min-h-11 w-full rounded-lg border border-[var(--line)] bg-white px-3 text-sm font-bold tracking-normal text-[var(--ink)] normal-case"
              >
                {nativeRouteSortSchema.options.map((option) => (
                  <option key={option} value={option}>
                    {nativeRouteSortLabels[option]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {notices.map((notice) => (
            <p key={notice} className="mt-3 text-xs text-[var(--ink-soft)]">
              {notice}
            </p>
          ))}
        </div>
      </section>

      <section className="page-shell py-10 sm:py-14">
        <DemoDataWarning />
        <div className="mt-8 grid gap-8 xl:grid-cols-[0.95fr_1.05fr]">
          <div>
            <div className="mb-5 flex items-center justify-between gap-4">
              <h2 className="text-xl font-black">
                {ranked.length} {ranked.length === 1 ? "route" : "routes"} found
              </h2>
              {origin.label || destination.label ? (
                <button
                  type="button"
                  onClick={() => {
                    setOrigin(emptyLocation);
                    setDestination(emptyLocation);
                    guidance.stop();
                    currentLocation.clear();
                    setFollowCurrentLocation(false);
                  }}
                  className="text-sm font-bold text-[var(--crimson)] hover:underline"
                >
                  Clear search
                </button>
              ) : null}
            </div>
            {ranked.length > 0 ? (
              <div className="grid gap-5">
                {ranked.map((entry) => (
                  <DiscoveryRouteCardWeb
                    key={entry.route.id}
                    route={entry.route}
                    selected={entry.route.id === selected?.id}
                    explanation={entry.scoreExplanation}
                    distanceToStartMeters={entry.distanceToStartMeters}
                    nearbyStart={entry.nearbyStart}
                    currentLocationOrigin={origin.label === "Current location"}
                    onSelect={() => setSelectedRouteId(entry.route.id)}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[var(--line)] bg-[var(--surface)] p-8 text-center">
                <p className="text-lg font-black">
                  No community route has been found between these places yet.
                </p>
                <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">
                  MGM does not fabricate a route. A local contributor can add
                  ordered points for community verification.
                </p>
                <Link
                  href={nativeRouteHref}
                  className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-[var(--crimson)] px-5 text-sm font-black text-white hover:bg-[var(--crimson-dark)]"
                >
                  Add Native Route
                </Link>
              </div>
            )}
          </div>

          <div className="min-w-0 xl:sticky xl:top-24 xl:self-start">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black">Interactive route map</h2>
                <p className="mt-1 text-xs text-[var(--ink-soft)]">
                  Select a card, route line, or numbered point. The free map
                  needs no account or API key.
                </p>
              </div>
              <span className="text-xs font-bold text-[var(--ink-soft)]">
                Community overlays · optional foreground location
              </span>
            </div>
            <fieldset className="mb-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3">
              <legend className="px-1 text-xs font-black tracking-[0.08em] text-[var(--ink-soft)] uppercase">
                Road guidance mode
              </legend>
              <div className="flex flex-wrap gap-2">
                {routingTravelModeSchema.options.map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    aria-label={`${travelModeLabels[mode]} road guidance`}
                    aria-pressed={guidanceMode === mode}
                    onClick={() => setGuidanceMode(mode)}
                    className={`min-h-10 rounded-full border px-3 text-xs font-black ${
                      guidanceMode === mode
                        ? "border-[var(--navy)] bg-[var(--navy)] text-white"
                        : "border-[var(--line)] bg-white hover:border-[var(--navy)]"
                    }`}
                  >
                    {travelModeLabels[mode]}
                  </button>
                ))}
              </div>
            </fieldset>
            {overlays.length > 0 ? (
              <RouteMap
                routes={overlays}
                selectedRouteId={selected?.id ?? null}
                onSelectRoute={setSelectedRouteId}
                label="Map of matching community routes"
                currentLocation={mapCurrentLocation(guidance.latestLocation)}
                followCurrentLocation={followCurrentLocation}
                onFollowCurrentLocationChange={setFollowCurrentLocation}
              />
            ) : (
              <div className="grid min-h-[24rem] place-items-center rounded-2xl border border-dashed border-[var(--line)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--ink-soft)]">
                No matching community geometry to display. MGM has not
                fabricated a route line.
              </div>
            )}

            {selected ? (
              <div className="mt-4 grid gap-4">
                {guidance.latestLocation ? (
                  <section className="rounded-2xl border border-blue-200 bg-blue-50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-black tracking-[0.08em] text-[var(--navy)] uppercase">
                          Foreground guidance
                        </p>
                        <h3 className="mt-1 text-lg font-black">
                          {guidance.message}
                        </h3>
                        <p className="mt-1 text-sm text-[var(--ink-soft)]">
                          Next:{" "}
                          {selected.points[guidance.nextPointIndex]?.label ??
                            selected.destination}
                          {guidance.distanceToNextMeters !== null
                            ? ` · ${formatLocationDistance(
                                guidance.distanceToNextMeters,
                              )}`
                            : ""}
                        </p>
                        {selected.points[guidance.nextPointIndex]
                          ?.guidanceNote ? (
                          <p className="mt-2 text-xs font-bold text-[var(--navy)]">
                            Contributor guidance:{" "}
                            {
                              selected.points[guidance.nextPointIndex]
                                ?.guidanceNote
                            }
                          </p>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {guidance.phase === "off-route" ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                guidance.rejoin();
                                guidance.recalculateRouting();
                              }}
                              className="min-h-11 rounded-lg bg-[var(--navy)] px-4 text-sm font-black text-white"
                            >
                              Rejoin this route
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                guidance.chooseAlternative();
                                setSelectedRouteId(null);
                                setSort("most-trusted");
                                setFollowCurrentLocation(false);
                              }}
                              className="min-h-11 rounded-lg border border-blue-300 bg-white px-4 text-sm font-black text-[var(--navy)]"
                            >
                              Find another community route
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                guidance.continueWithoutGuidance();
                                setFollowCurrentLocation(false);
                              }}
                              className="min-h-11 rounded-lg border border-blue-300 bg-white px-4 text-sm font-black text-[var(--navy)]"
                            >
                              Continue without guidance
                            </button>
                          </>
                        ) : guidance.phase === "idle" ||
                          guidance.phase === "paused" ||
                          guidance.phase === "completed" ||
                          guidance.phase === "error" ? (
                          <button
                            type="button"
                            onClick={() => {
                              guidance.start();
                              setFollowCurrentLocation(true);
                            }}
                            className="min-h-11 rounded-lg bg-[var(--navy)] px-4 text-sm font-black text-white"
                          >
                            Start guidance
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={guidance.recalculateRouting}
                              className="min-h-11 rounded-lg border border-blue-300 bg-white px-4 text-sm font-black text-[var(--navy)]"
                            >
                              Update temporary path
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                guidance.stop();
                                setFollowCurrentLocation(false);
                              }}
                              className="min-h-11 rounded-lg border border-blue-300 bg-white px-4 text-sm font-black text-[var(--navy)]"
                            >
                              Stop guidance
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    <p className="mt-3 text-xs leading-5 text-[var(--ink-soft)]">
                      Tracking runs only while guidance is active and this
                      Explore page remains open. MGM does not save movement
                      history.
                    </p>
                  </section>
                ) : null}
                {guidance.phase === "rejoining-route" &&
                rejoinPoints.length === 2 ? (
                  <div className="grid gap-3">
                    <RouteDirectionsPanel
                      origin="Current location"
                      destination={
                        selected.points[guidance.rejoinPointIndex ?? 0]
                          ?.label ?? selected.origin
                      }
                      mode={guidanceMode}
                      routing={rejoinRouting}
                      title="Temporary path to rejoin selected route"
                    />
                    <p className="text-xs leading-5 text-[var(--ink-soft)]">
                      This temporary rejoin path does not modify, verify, or
                      replace the selected community route.
                    </p>
                  </div>
                ) : null}
                {guidance.latestLocation && accessPoints.length === 2 ? (
                  <div className="grid gap-3">
                    <RouteDirectionsPanel
                      origin="Current location"
                      destination={selected.points[0]?.label ?? selected.origin}
                      mode={guidanceMode}
                      routing={accessRouting}
                      title="Temporary path to route start"
                    />
                    {!accessRouting.path &&
                    selectedRanking?.distanceToStartMeters !== null &&
                    selectedRanking?.distanceToStartMeters !== undefined ? (
                      <p className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm font-bold text-[var(--navy)]">
                        Route start is approximately{" "}
                        {formatLocationDistance(
                          selectedRanking.distanceToStartMeters,
                        )}{" "}
                        away. Road guidance to this route start is unavailable;
                        MGM has not drawn a direct line as navigation.
                      </p>
                    ) : null}
                    <p className="text-xs leading-5 text-[var(--ink-soft)]">
                      When road guidance is requested, the current point may be
                      sent to the configured routing provider. MGM does not save
                      it. This temporary path is not community verified and
                      never changes the published route.
                    </p>
                  </div>
                ) : null}
                <RouteDirectionsPanel
                  origin={selected.origin}
                  destination={selected.destination}
                  mode={guidanceMode}
                  routing={routing}
                />
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-strong)] p-5">
                  <p className="text-xs font-black tracking-[0.1em] text-[var(--crimson-dark)] uppercase">
                    Selected route · important points
                  </p>
                  <ol className="mt-3 grid gap-2 text-sm">
                    {selected.points.map((point, index) => (
                      <li key={point.id} className="flex gap-3">
                        <span className="font-black">{index + 1}.</span>
                        <span>
                          {point.label}
                          <span className="ml-2 text-xs text-[var(--ink-soft)]">
                            {point.kind === "origin" ||
                            point.kind === "destination"
                              ? point.kind
                              : point.behavior}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}
