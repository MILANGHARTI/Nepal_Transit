"use client";

import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";

import { configuredProgramId, normalizeSolanaError } from "@mgm/sdk";

import {
  LocationSelectorWeb,
  type LocationOption,
  type SelectedLocation,
} from "@/components/maps/location-selector.web";
import { RouteDirectionsPanel } from "@/components/maps/route-directions-panel";
import { RouteMap } from "@/components/maps/route-map";
import { useNativeRouteDemo } from "@/components/providers/native-route-demo-provider.web";
import { useMgmWalletStatus } from "@/components/wallet/wallet-provider.web";
import { submitNativeRouteOnDevnet } from "@/features/native-routes/chain.web";
import { indexConfirmedNativeRoutePublication } from "@/features/native-routes/gateway.web";
import type { NativeRoute } from "@/features/native-routes/model";
import {
  travelModeLabels,
  travelModeIcons,
} from "@/features/native-routes/model";
import {
  MAX_NATIVE_ROUTE_INTERMEDIATE_WAYPOINTS,
  MAX_NATIVE_ROUTE_WAYPOINTS,
  nativeRoutePayloadSchema,
  travelModeSchema,
  type NativeRouteCoordinate,
  type NativeRoutePayload,
  type NativeRoutePoint,
  type TravelMode,
} from "@/features/native-routes/schema";
import { normalizeCommunityTravelMode } from "@/features/routes/routing/route-normalization";
import { useRoadRouting } from "@/features/routes/routing/use-road-routing.web";
import { hashNativeRoutePayloadHex } from "@/lib/hashing/native-route";

const inputClass =
  "mt-2 min-h-12 w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--navy)]";
const buttonClass =
  "inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-3 text-sm font-black disabled:cursor-not-allowed disabled:opacity-45";

const emptyLocation: SelectedLocation = {
  label: "",
  placeId: null,
  coordinates: null,
};

function slugPart(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("en")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 36);
}

function point(
  id: string,
  label: string,
  coordinates: NativeRouteCoordinate,
  behavior: NativeRoutePoint["behavior"] = "stop",
): NativeRoutePoint {
  return { id, label, coordinates, behavior };
}

function endpoints(
  origin: SelectedLocation,
  destination: SelectedLocation,
): NativeRoutePoint[] {
  if (!origin.coordinates || !destination.coordinates) return [];
  return [
    point("native-origin", origin.label, origin.coordinates, "stop"),
    point(
      "native-destination",
      destination.label,
      destination.coordinates,
      "stop",
    ),
  ];
}

function ManualCoordinates({
  label,
  value,
  onChange,
}: {
  label: string;
  value: SelectedLocation;
  onChange(value: SelectedLocation): void;
}) {
  const [longitude, setLongitude] = useState(
    value.coordinates?.[0].toString() ?? "",
  );
  const [latitude, setLatitude] = useState(
    value.coordinates?.[1].toString() ?? "",
  );
  return (
    <details className="mt-3 rounded-lg border border-[var(--line)] bg-white p-3">
      <summary className="cursor-pointer text-xs font-black text-[var(--navy)]">
        Enter {label.toLocaleLowerCase("en")} coordinates manually
      </summary>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="text-xs font-bold">
          Longitude
          <input
            value={longitude}
            onChange={(event) => setLongitude(event.target.value)}
            inputMode="decimal"
            className={inputClass}
          />
        </label>
        <label className="text-xs font-bold">
          Latitude
          <input
            value={latitude}
            onChange={(event) => setLatitude(event.target.value)}
            inputMode="decimal"
            className={inputClass}
          />
        </label>
      </div>
      <button
        type="button"
        onClick={() => {
          const lng = Number(longitude);
          const lat = Number(latitude);
          if (
            Number.isFinite(lng) &&
            Number.isFinite(lat) &&
            lng >= -180 &&
            lng <= 180 &&
            lat >= -90 &&
            lat <= 90
          ) {
            onChange({ ...value, coordinates: [lng, lat] });
          }
        }}
        className="mt-3 min-h-10 rounded-lg border border-[var(--line)] px-3 text-xs font-black hover:border-[var(--navy)]"
      >
        Use coordinates
      </button>
    </details>
  );
}

export function NativeRouteBuilderWeb({
  locationOptions,
  initialOrigin,
  initialDestination,
}: {
  locationOptions: LocationOption[];
  initialOrigin: string;
  initialDestination: string;
}) {
  const router = useRouter();
  const { connection } = useConnection();
  const wallet = useWallet();
  const { networkStatus } = useMgmWalletStatus();
  const demo = useNativeRouteDemo();
  const configuredProgramValue = process.env.NEXT_PUBLIC_MGM_PROGRAM_ID?.trim();
  const programId = configuredProgramId(configuredProgramValue);
  const programMisconfigured = Boolean(configuredProgramValue) && !programId;
  const chainMode = programId !== null;
  const initialLocation = useCallback(
    (label: string) => {
      const match = locationOptions.find(
        (option) =>
          option.label.toLocaleLowerCase("en") ===
          label.trim().toLocaleLowerCase("en"),
      );
      return match ?? { ...emptyLocation, label };
    },
    [locationOptions],
  );
  const [step, setStep] = useState(1);
  const [origin, setOrigin] = useState<SelectedLocation>(() =>
    initialLocation(initialOrigin),
  );
  const [destination, setDestination] = useState<SelectedLocation>(() =>
    initialLocation(initialDestination),
  );
  const [travelMode, setTravelMode] = useState<TravelMode | null>(null);
  const [routePoints, setRoutePoints] = useState<NativeRoutePoint[]>([]);
  const [history, setHistory] = useState<NativeRoutePoint[][]>([]);
  const [estimatedDurationMinutes, setEstimatedDurationMinutes] = useState("");
  const [estimatedCostNpr, setEstimatedCostNpr] = useState("0");
  const [longJourney, setLongJourney] = useState(false);
  const [bestTravelTime, setBestTravelTime] = useState("");
  const [accessibilityInfo, setAccessibilityInfo] = useState("");
  const [trafficWarning, setTrafficWarning] = useState("");
  const [roadConditionWarning, setRoadConditionWarning] = useState("");
  const [localTip, setLocalTip] = useState("");
  const [description, setDescription] = useState("");
  const [review, setReview] = useState<NativeRoutePayload | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pushPoints = useCallback((next: NativeRoutePoint[]) => {
    setRoutePoints((current) => {
      setHistory((previous) => [...previous.slice(-19), current]);
      return next;
    });
  }, []);

  const syncEndpointsFromPoints = useCallback((next: NativeRoutePoint[]) => {
    const first = next[0];
    const last = next.at(-1);
    if (!first || !last) return;
    setOrigin((current) =>
      current.label === first.label &&
      current.coordinates?.[0] === first.coordinates[0] &&
      current.coordinates?.[1] === first.coordinates[1]
        ? current
        : {
            ...current,
            label: first.label,
            coordinates: first.coordinates,
            placeId: null,
          },
    );
    setDestination((current) =>
      current.label === last.label &&
      current.coordinates?.[0] === last.coordinates[0] &&
      current.coordinates?.[1] === last.coordinates[1]
        ? current
        : {
            ...current,
            label: last.label,
            coordinates: last.coordinates,
            placeId: null,
          },
    );
  }, []);

  const renamePoint = useCallback(
    (
      pointId: string,
      label: string,
      endpoint: "origin" | "destination" | null,
    ) => {
      setRoutePoints((current) =>
        current.map((candidate) =>
          candidate.id === pointId ? { ...candidate, label } : candidate,
        ),
      );
      if (endpoint === "origin") {
        setOrigin((current) => ({ ...current, label, placeId: null }));
      }
      if (endpoint === "destination") {
        setDestination((current) => ({ ...current, label, placeId: null }));
      }
    },
    [],
  );

  const setEndpointPoints = useCallback(() => {
    const next = endpoints(origin, destination);
    setRoutePoints(next);
    setHistory([]);
  }, [destination, origin]);

  const addPoint = useCallback(
    (coordinates: NativeRouteCoordinate) => {
      if (routePoints.length < 2) return;
      if (routePoints.length >= MAX_NATIVE_ROUTE_WAYPOINTS) {
        setError(
          `You can add up to ${MAX_NATIVE_ROUTE_INTERMEDIATE_WAYPOINTS} road guidance points.`,
        );
        return;
      }
      const destinationPoint = routePoints.at(-1)!;
      const waypointIndex = routePoints.length - 1;
      pushPoints([
        ...routePoints.slice(0, -1),
        point(
          crypto.randomUUID(),
          `Waypoint ${waypointIndex}`,
          coordinates,
          "pass-through",
        ),
        destinationPoint,
      ]);
    },
    [pushPoints, routePoints],
  );

  const movePoint = useCallback(
    (pointId: string, coordinates: NativeRouteCoordinate) => {
      pushPoints(
        routePoints.map((candidate) =>
          candidate.id === pointId ? { ...candidate, coordinates } : candidate,
        ),
      );
      if (pointId === "native-origin") {
        setOrigin((current) => ({ ...current, coordinates, placeId: null }));
      }
      if (pointId === "native-destination") {
        setDestination((current) => ({
          ...current,
          coordinates,
          placeId: null,
        }));
      }
    },
    [pushPoints, routePoints],
  );

  const normalizedRoutingMode = normalizeCommunityTravelMode(
    travelMode ?? "car",
  );
  const routingPoints = useMemo(
    () =>
      routePoints.map((routePoint, index, points) => ({
        ...routePoint,
        placeId:
          index === 0
            ? origin.placeId
            : index === points.length - 1
              ? destination.placeId
              : null,
        kind:
          index === 0
            ? ("origin" as const)
            : index === points.length - 1
              ? ("destination" as const)
              : ("waypoint" as const),
      })),
    [destination.placeId, origin.placeId, routePoints],
  );
  const routing = useRoadRouting({
    routeId: "native-builder",
    points: routingPoints,
    mode: normalizedRoutingMode.mode,
  });
  const displayedRouting =
    normalizedRoutingMode.warning && routing.path
      ? {
          ...routing,
          path: {
            ...routing.path,
            warnings: [
              normalizedRoutingMode.warning,
              ...routing.path.warnings.filter(
                (warning) => warning !== normalizedRoutingMode.warning,
              ),
            ],
          },
        }
      : routing;

  const routeOverlay = useMemo(
    () => [
      {
        id: "native-builder",
        name: `${origin.label || "Origin"} to ${destination.label || "Destination"}`,
        color: "#B4233B",
        points: routingPoints,
        path: routing.path?.path ?? null,
        pathSource: routing.path?.provider ?? null,
        isCommunityRoute: true,
      },
    ],
    [destination.label, origin.label, routing.path, routingPoints],
  );

  const goToStep = (nextStep: number) => {
    setError(null);
    if (step === 1 && nextStep > step) {
      if (!origin.label.trim() || !destination.label.trim()) {
        setError("Origin and destination are required.");
        return;
      }
      if (
        origin.label.trim().toLocaleLowerCase("en") ===
        destination.label.trim().toLocaleLowerCase("en")
      ) {
        setError("Origin and destination must be different.");
        return;
      }
      if (!origin.coordinates || !destination.coordinates) {
        setError(
          "Select a suggested place or enter valid coordinates for both endpoints.",
        );
        return;
      }
    }
    if (step === 2 && nextStep > step && !travelMode) {
      setError("Choose a travel mode.");
      return;
    }
    if (step === 3 && nextStep > step && routePoints.length < 2) {
      setError("Add at least the origin and destination route points.");
      return;
    }
    setStep(nextStep);
  };

  const beginReview = () => {
    const parsed = nativeRoutePayloadSchema.safeParse({
      payloadVersion: 1,
      origin,
      destination,
      travelMode,
      routePoints,
      estimatedDurationMinutes,
      estimatedCostNpr,
      longJourney,
      bestTravelTime,
      accessibilityInfo,
      trafficWarning,
      roadConditionWarning,
      localTip,
      description,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Review the route details.");
      return;
    }
    setReview(parsed.data);
    setError(null);
    setStep(5);
  };

  const publish = async () => {
    if (!review || !confirmed) return;
    if (!wallet.connected || !wallet.publicKey) {
      setError("Connect a compatible Solana wallet before final publication.");
      return;
    }
    if (programMisconfigured) {
      setError(
        "MGM chain mode is disabled because the configured Devnet program ID is invalid.",
      );
      return;
    }
    if (chainMode && networkStatus !== "devnet") {
      setError("Wait until the wallet control confirms Solana Devnet.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const id = crypto.randomUUID();
      const suffix = id.slice(0, 8);
      const originSlug = slugPart(review.origin.label) || "origin";
      const destinationSlug =
        slugPart(review.destination.label) || "destination";
      const requestedSlug = `${originSlug}-${destinationSlug}-${suffix}`;
      const now = new Date().toISOString();
      const chainResult = programId
        ? await submitNativeRouteOnDevnet({
            connection,
            wallet,
            programId,
            payload: review,
          })
        : null;
      let indexed: { id: string; slug: string; indexed: true } | null = null;
      let indexingDelayed = false;
      if (chainResult) {
        try {
          indexed = await indexConfirmedNativeRoutePublication({
            id,
            slug: requestedSlug,
            proposalAddress: chainResult.proposalAddress,
            transactionSignature: chainResult.signature,
            route: review,
          });
        } catch {
          indexingDelayed = true;
        }
      }
      const route: NativeRoute = {
        ...review,
        id: indexed?.id ?? id,
        slug: indexed?.slug ?? requestedSlug,
        submitterWallet: wallet.publicKey.toBase58(),
        submitterReputation: 100,
        canonicalPayloadHash: await hashNativeRoutePayloadHex(review),
        chainProposalAddress: chainResult?.proposalAddress ?? null,
        transactionSignature: chainResult?.signature ?? null,
        status: "pending",
        confirmationCount: 0,
        challengeCount: 0,
        trustScore: 18,
        likeCount: 0,
        commentCount: 0,
        lastConfirmedAt: null,
        createdAt: now,
        updatedAt: now,
        isDemo: !chainResult,
        verifications: [],
      };
      const result = demo.submit(route);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      router.push(
        `/native-routes/${route.slug}?created=${chainResult ? "devnet" : "demo"}${indexingDelayed ? "&index=delayed" : ""}`,
      );
    } catch (cause) {
      setError(normalizeSolanaError(cause).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-strong)] p-5 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">Native Route builder</p>
          <h2 className="display-type mt-4 text-3xl font-bold">
            Step {step} of 5
          </h2>
        </div>
        <span className="rounded-full bg-[var(--green-soft)] px-3 py-1 text-xs font-black text-[var(--green)]">
          Waypoint editing is free · no signature
        </span>
      </div>

      <ol
        className="mt-6 grid grid-cols-5 gap-2"
        aria-label="Contribution steps"
      >
        {["Locations", "Mode", "Route", "Details", "Review"].map(
          (item, index) => (
            <li
              key={item}
              aria-current={step === index + 1 ? "step" : undefined}
              className={`rounded-lg px-2 py-2 text-center text-[0.65rem] font-black sm:text-xs ${
                step === index + 1
                  ? "bg-[var(--navy)] text-white"
                  : "bg-[var(--canvas)] text-[var(--ink-soft)]"
              }`}
            >
              {index + 1}. {item}
            </li>
          ),
        )}
      </ol>

      {step === 1 ? (
        <div className="mt-7 grid gap-6 md:grid-cols-2">
          <div>
            <LocationSelectorWeb
              label="Origin"
              name="native-origin"
              value={origin}
              options={locationOptions}
              placeholder="Choose or enter an origin"
              onChange={setOrigin}
            />
            <ManualCoordinates
              label="Origin"
              value={origin}
              onChange={setOrigin}
            />
          </div>
          <div>
            <LocationSelectorWeb
              label="Destination"
              name="native-destination"
              value={destination}
              options={locationOptions}
              placeholder="Choose or enter a destination"
              onChange={setDestination}
            />
            <ManualCoordinates
              label="Destination"
              value={destination}
              onChange={setDestination}
            />
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <fieldset className="mt-7">
          <legend className="text-lg font-black">
            How is this route travelled?
          </legend>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {travelModeSchema.options.map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={travelMode === mode}
                onClick={() => setTravelMode(mode)}
                className={`min-h-20 rounded-xl border p-4 text-left ${
                  travelMode === mode
                    ? "border-[var(--navy)] bg-[var(--navy)] text-white"
                    : "border-[var(--line)] bg-[var(--canvas)] hover:border-[var(--navy)]"
                }`}
              >
                <span className="text-xl font-black">
                  {travelModeIcons[mode]}
                </span>
                <span className="mt-2 block text-sm font-black">
                  {travelModeLabels[mode]}
                </span>
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}

      {step === 3 ? (
        <div className="mt-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-black">Build the community route</h3>
              <p className="mt-1 text-sm text-[var(--ink-soft)]">
                Tap the map to add an intermediate point. Drag markers when the
                active provider supports it. You can add up to 10 road guidance
                points.
              </p>
            </div>
            {routePoints.length === 0 ? (
              <button
                type="button"
                onClick={setEndpointPoints}
                className={`${buttonClass} bg-[var(--navy)] text-white`}
              >
                Add origin and destination
              </button>
            ) : null}
          </div>
          <div className="mt-4">
            <RouteMap
              routes={routeOverlay}
              label="Editable Native Route map"
              selectedRouteId="native-builder"
              editable
              onAddPoint={addPoint}
              onMovePoint={movePoint}
            />
          </div>
          <div className="mt-4">
            <RouteDirectionsPanel
              origin={origin.label}
              destination={destination.label}
              mode={normalizedRoutingMode.mode}
              routing={displayedRouting}
              title="Native Route road guidance"
            />
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={history.length === 0}
              onClick={() => {
                const previous = history.at(-1);
                if (!previous) return;
                setRoutePoints(previous);
                syncEndpointsFromPoints(previous);
                setHistory((current) => current.slice(0, -1));
              }}
              className={`${buttonClass} border border-[var(--line)]`}
            >
              Undo last change
            </button>
            <button
              type="button"
              disabled={routePoints.length === 0}
              onClick={() => pushPoints([])}
              className={`${buttonClass} border border-[var(--line)]`}
            >
              Clear route
            </button>
            <button
              type="button"
              onClick={setEndpointPoints}
              className={`${buttonClass} border border-[var(--line)]`}
            >
              Reset to endpoints
            </button>
            <span className="self-center text-xs font-bold text-[var(--ink-soft)]">
              {Math.max(0, routePoints.length - 2)}/
              {MAX_NATIVE_ROUTE_INTERMEDIATE_WAYPOINTS} guidance points
            </span>
          </div>
          <ol
            className="mt-5 grid gap-2"
            aria-label="Ordered Native Route points"
          >
            {routePoints.map((routePoint, index) => {
              const endpoint = index === 0 || index === routePoints.length - 1;
              return (
                <li
                  key={routePoint.id}
                  className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--line)] bg-[var(--canvas)] p-3"
                >
                  <span className="grid size-7 place-items-center rounded-full bg-[var(--crimson)] text-xs font-black text-white">
                    {index + 1}
                  </span>
                  <div className="min-w-[12rem] flex-1">
                    <label className="text-[0.65rem] font-black tracking-[0.06em] text-[var(--ink-soft)] uppercase">
                      Approximate address or label
                      <input
                        aria-label={`Point ${index + 1} label`}
                        value={routePoint.label}
                        onChange={(event) =>
                          renamePoint(
                            routePoint.id,
                            event.target.value,
                            index === 0
                              ? "origin"
                              : index === routePoints.length - 1
                                ? "destination"
                                : null,
                          )
                        }
                        className="mt-1 min-h-10 w-full min-w-0 rounded-lg border border-[var(--line)] bg-white px-3 text-sm font-medium tracking-normal text-[var(--ink)] normal-case"
                      />
                    </label>
                    <p className="mt-1 break-all text-[0.7rem] text-[var(--ink-soft)]">
                      {routePoint.coordinates[1].toFixed(6)},{" "}
                      {routePoint.coordinates[0].toFixed(6)}
                    </p>
                  </div>
                  <label className="text-[0.65rem] font-black tracking-[0.06em] text-[var(--ink-soft)] uppercase">
                    Point type
                    <select
                      aria-label={`Point ${index + 1} type`}
                      value={routePoint.behavior}
                      disabled={endpoint}
                      onChange={(event) =>
                        pushPoints(
                          routePoints.map((candidate) =>
                            candidate.id === routePoint.id
                              ? {
                                  ...candidate,
                                  behavior: event.target.value as
                                    "pass-through" | "stop",
                                }
                              : candidate,
                          ),
                        )
                      }
                      className="mt-1 min-h-10 rounded-lg border border-[var(--line)] bg-white px-2 text-xs font-bold tracking-normal text-[var(--ink)] normal-case disabled:bg-[var(--canvas)]"
                    >
                      <option value="pass-through">Pass-through</option>
                      <option value="stop">Stop</option>
                    </select>
                  </label>
                  {!endpoint ? (
                    <div className="flex gap-1">
                      <button
                        type="button"
                        aria-label={`Move ${routePoint.label} earlier`}
                        disabled={index === 1}
                        onClick={() => {
                          const next = [...routePoints];
                          const previousPoint = next[index - 1];
                          const currentPoint = next[index];
                          if (!previousPoint || !currentPoint) return;
                          next[index - 1] = currentPoint;
                          next[index] = previousPoint;
                          pushPoints(next);
                        }}
                        className="min-h-10 rounded border border-[var(--line)] px-2 font-black disabled:opacity-40"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${routePoint.label} later`}
                        disabled={index === routePoints.length - 2}
                        onClick={() => {
                          const next = [...routePoints];
                          const currentPoint = next[index];
                          const nextPoint = next[index + 1];
                          if (!currentPoint || !nextPoint) return;
                          next[index] = nextPoint;
                          next[index + 1] = currentPoint;
                          pushPoints(next);
                        }}
                        className="min-h-10 rounded border border-[var(--line)] px-2 font-black disabled:opacity-40"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          pushPoints(
                            routePoints.filter(
                              (candidate) => candidate.id !== routePoint.id,
                            ),
                          )
                        }
                        className="min-h-10 rounded border border-red-200 px-2 text-xs font-black text-red-800"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs font-black text-[var(--ink-soft)]">
                      {index === 0 ? "Origin" : "Destination"}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      ) : null}

      {step === 4 ? (
        <div className="mt-7 grid gap-5 sm:grid-cols-2">
          <label className="text-sm font-black">
            Estimated duration (minutes)
            <input
              value={estimatedDurationMinutes}
              onChange={(event) =>
                setEstimatedDurationMinutes(event.target.value)
              }
              type="number"
              min="1"
              max="1440"
              className={inputClass}
            />
          </label>
          <label className="text-sm font-black">
            Estimated cost or fare (NPR)
            <input
              value={estimatedCostNpr}
              onChange={(event) => setEstimatedCostNpr(event.target.value)}
              type="number"
              min="0"
              className={inputClass}
            />
          </label>
          <label className="flex items-center gap-3 rounded-lg bg-[var(--canvas)] p-4 text-sm font-bold sm:col-span-2">
            <input
              type="checkbox"
              checked={longJourney}
              onChange={(event) => setLongJourney(event.target.checked)}
            />
            This is intentionally a long journey over 180 minutes.
          </label>
          {[
            ["Best travel time", bestTravelTime, setBestTravelTime, 120],
            [
              "Accessibility information",
              accessibilityInfo,
              setAccessibilityInfo,
              300,
            ],
            ["Traffic warning", trafficWarning, setTrafficWarning, 300],
            [
              "Road-condition warning",
              roadConditionWarning,
              setRoadConditionWarning,
              300,
            ],
            ["Local tip", localTip, setLocalTip, 300],
            ["Short description", description, setDescription, 500],
          ].map(([label, value, setter, maximum]) => (
            <label key={String(label)} className="text-sm font-black">
              {String(label)} <span className="font-normal">(optional)</span>
              <textarea
                value={String(value)}
                onChange={(event) =>
                  (setter as (next: string) => void)(event.target.value)
                }
                maxLength={Number(maximum)}
                rows={3}
                className={inputClass}
              />
            </label>
          ))}
        </div>
      ) : null}

      {step === 5 && review ? (
        <div className="mt-7">
          <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <RouteMap routes={routeOverlay} label="Native Route review map" />
              <div className="mt-4">
                <RouteDirectionsPanel
                  origin={review.origin.label}
                  destination={review.destination.label}
                  mode={normalizedRoutingMode.mode}
                  routing={displayedRouting}
                  title="Reviewed road guidance"
                />
              </div>
            </div>
            <div>
              <h3 className="text-xl font-black">
                {review.origin.label} → {review.destination.label}
              </h3>
              <dl className="mt-4 grid gap-3 text-sm">
                <div className="flex justify-between gap-4 border-b border-[var(--line)] pb-3">
                  <dt>Travel type</dt>
                  <dd className="font-black">
                    {travelModeLabels[review.travelMode]}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-[var(--line)] pb-3">
                  <dt>Duration</dt>
                  <dd className="font-black">
                    {review.estimatedDurationMinutes} min
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-[var(--line)] pb-3">
                  <dt>Cost</dt>
                  <dd className="font-black">NPR {review.estimatedCostNpr}</dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-[var(--line)] pb-3">
                  <dt>Routed distance</dt>
                  <dd className="font-black">
                    {displayedRouting.path
                      ? `${(displayedRouting.path.distanceMeters / 1_000).toFixed(1)} km`
                      : "Unavailable"}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt>Ordered points</dt>
                  <dd className="font-black">{review.routePoints.length}</dd>
                </div>
              </dl>
              <h4 className="mt-5 text-sm font-black">
                Ordered contributor points
              </h4>
              <ol className="mt-3 grid gap-2 text-xs">
                {review.routePoints.map((routePoint, index) => (
                  <li
                    key={routePoint.id}
                    className="rounded-lg border border-[var(--line)] bg-[var(--canvas)] p-3"
                  >
                    <strong>
                      {index + 1}. {routePoint.label}
                    </strong>
                    <span className="ml-2 text-[var(--ink-soft)]">
                      {routePoint.behavior}
                    </span>
                  </li>
                ))}
              </ol>
              <dl className="mt-5 grid gap-2 text-xs">
                {[
                  ["Best travel time", review.bestTravelTime],
                  ["Accessibility", review.accessibilityInfo],
                  ["Traffic warning", review.trafficWarning],
                  ["Road condition", review.roadConditionWarning],
                  ["Local tip", review.localTip],
                  ["Description", review.description],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-lg bg-[var(--canvas)] p-3"
                  >
                    <dt className="font-black">{label}</dt>
                    <dd className="mt-1 text-[var(--ink-soft)]">
                      {value ?? "Not provided"}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="mt-5 rounded-xl bg-[var(--canvas)] p-4 text-xs leading-5 text-[var(--ink-soft)]">
                <p>
                  <strong className="text-[var(--ink)]">Off-chain:</strong>{" "}
                  labels, Place IDs when selected, geometry, travel details,
                  warnings, and local tips.
                </p>
                <p className="mt-2">
                  <strong className="text-[var(--ink)]">Trust layer:</strong>{" "}
                  canonical SHA-256 route hash, travel-mode enum, proposal
                  identity, verification, final status, and reputation.
                </p>
              </div>
            </div>
          </div>
          <label className="mt-6 flex items-start gap-3 rounded-xl border border-[var(--line)] bg-[var(--green-soft)] p-4 text-sm font-bold">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
              className="mt-1"
            />
            I reviewed the ordered points and understand this begins as a
            community suggestion—not an official or verified route.
          </label>
        </div>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="mt-6 rounded-lg bg-red-50 p-3 text-sm text-red-800"
        >
          {error}
        </p>
      ) : null}

      <div className="mt-7 flex flex-col justify-between gap-3 border-t border-[var(--line)] pt-6 sm:flex-row">
        <button
          type="button"
          disabled={step === 1 || busy}
          onClick={() => {
            setReview(null);
            goToStep(step - 1);
          }}
          className={`${buttonClass} border border-[var(--line)] bg-white`}
        >
          Back
        </button>
        {step < 4 ? (
          <button
            type="button"
            onClick={() => goToStep(step + 1)}
            className={`${buttonClass} bg-[var(--navy)] text-white`}
          >
            Continue
          </button>
        ) : step === 4 ? (
          <button
            type="button"
            onClick={beginReview}
            className={`${buttonClass} bg-[var(--navy)] text-white`}
          >
            Review Native Route
          </button>
        ) : (
          <button
            type="button"
            disabled={!confirmed || busy}
            onClick={() => void publish()}
            className={`${buttonClass} bg-[var(--crimson)] text-white`}
          >
            {busy
              ? "Publishing…"
              : chainMode
                ? "Publish to Devnet"
                : "Add to local demonstration"}
          </button>
        )}
      </div>
    </div>
  );
}
