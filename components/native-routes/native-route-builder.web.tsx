"use client";

import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { configuredProgramId, normalizeSolanaError } from "@mgm/sdk";

import type {
  LocationOption,
  SelectedLocation,
} from "@/components/maps/location-selector.web";
import { RouteDirectionsPanel } from "@/components/maps/route-directions-panel";
import { RouteMap } from "@/components/maps/route-map";
import { useNativeRouteDemo } from "@/components/providers/native-route-demo-provider.web";
import { useMgmWalletStatus } from "@/components/wallet/wallet-provider.web";
import {
  NativeRouteDetailsStep,
  type NativeRouteDetailsValue,
} from "@/components/native-routes/builder/native-route-details-step";
import {
  builderButtonClass,
  createEndpointPoints,
  createNativeRoutePoint,
  emptyBuilderLocation,
  nativeRouteSlugPart,
} from "@/components/native-routes/builder/native-route-builder-state";
import { NativeRouteLocationStepWeb } from "@/components/native-routes/builder/native-route-location-step.web";
import { NativeRouteModeStep } from "@/components/native-routes/builder/native-route-mode-step";
import { WaypointListEditor } from "@/components/native-routes/builder/waypoint-list-editor";
import { submitNativeRouteOnDevnet } from "@/features/native-routes/chain.web";
import { indexConfirmedNativeRoutePublication } from "@/features/native-routes/gateway.web";
import type { NativeRoute } from "@/features/native-routes/model";
import { travelModeLabels } from "@/features/native-routes/model";
import {
  MAX_NATIVE_ROUTE_INTERMEDIATE_WAYPOINTS,
  MAX_NATIVE_ROUTE_WAYPOINTS,
  nativeRoutePayloadSchema,
  type NativeRouteCoordinate,
  type NativeRoutePayload,
  type NativeRoutePoint,
  type TravelMode,
} from "@/features/native-routes/schema";
import { normalizeCommunityTravelMode } from "@/features/routes/routing/route-normalization";
import type { RoutingWaypoint } from "@/features/routes/routing/routing-types";
import { useRoadRouting } from "@/features/routes/routing/use-road-routing.web";
import { hashNativeRoutePayloadHex } from "@/lib/hashing/native-route";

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
      return match ?? { ...emptyBuilderLocation, label };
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
  const routePointsRef = useRef(routePoints);
  useEffect(() => {
    routePointsRef.current = routePoints;
  }, [routePoints]);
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
  const [originFromGeolocation, setOriginFromGeolocation] = useState(false);
  const [originPrivacyConfirmed, setOriginPrivacyConfirmed] = useState(false);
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
    const next = createEndpointPoints(origin, destination);
    setRoutePoints(next);
    setHistory([]);
  }, [destination, origin]);

  const addPoint = useCallback(
    (coordinates: NativeRouteCoordinate) => {
      const current = routePointsRef.current;
      if (current.length < 2) return;
      if (current.length >= MAX_NATIVE_ROUTE_WAYPOINTS) {
        setError(
          `You can add up to ${MAX_NATIVE_ROUTE_INTERMEDIATE_WAYPOINTS} road guidance points.`,
        );
        return;
      }
      const destinationPoint = current.at(-1)!;
      const waypointIndex = current.length - 1;
      pushPoints([
        ...current.slice(0, -1),
        createNativeRoutePoint(
          crypto.randomUUID(),
          `Waypoint ${waypointIndex}`,
          coordinates,
          "pass-through",
        ),
        destinationPoint,
      ]);
    },
    [pushPoints],
  );

  const movePoint = useCallback(
    (pointId: string, coordinates: NativeRouteCoordinate) => {
      const current = routePointsRef.current;
      pushPoints(
        current.map((candidate) =>
          candidate.id === pointId ? { ...candidate, coordinates } : candidate,
        ),
      );
      if (pointId === "native-origin") {
        setOriginFromGeolocation(false);
        setOriginPrivacyConfirmed(false);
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
    [pushPoints],
  );

  const changeGuidance = useCallback(
    (pointId: string, guidanceNote: string) => {
      setRoutePoints((current) =>
        current.map((candidate) =>
          candidate.id === pointId ? { ...candidate, guidanceNote } : candidate,
        ),
      );
    },
    [],
  );

  const normalizedRoutingMode = normalizeCommunityTravelMode(
    travelMode ?? "car",
  );
  const routingPointSignature = JSON.stringify(
    routePoints.map((routePoint, index, points) => ({
      id: routePoint.id,
      label: routePoint.label,
      coordinates: routePoint.coordinates,
      behavior: routePoint.behavior,
      placeId:
        index === 0
          ? origin.placeId
          : index === points.length - 1
            ? destination.placeId
            : null,
      kind:
        index === 0
          ? "origin"
          : index === points.length - 1
            ? "destination"
            : "waypoint",
    })),
  );
  const routingPoints = useMemo(
    () => JSON.parse(routingPointSignature) as RoutingWaypoint[],
    [routingPointSignature],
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
          "Pick both endpoints on the map, select suggested places, or use valid advanced coordinates.",
        );
        return;
      }
      if (
        origin.coordinates[0] === destination.coordinates[0] &&
        origin.coordinates[1] === destination.coordinates[1]
      ) {
        setError("Origin and destination cannot be the same map point.");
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
      payloadVersion: 2,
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
    if (
      !review ||
      !confirmed ||
      (originFromGeolocation && !originPrivacyConfirmed)
    ) {
      return;
    }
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
      const originSlug = nativeRouteSlugPart(review.origin.label) || "origin";
      const destinationSlug =
        nativeRouteSlugPart(review.destination.label) || "destination";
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
        <NativeRouteLocationStepWeb
          origin={origin}
          destination={destination}
          options={locationOptions}
          onOriginChange={setOrigin}
          onDestinationChange={setDestination}
          originFromGeolocation={originFromGeolocation}
          onOriginSourceChange={(source) => {
            setOriginFromGeolocation(source === "geolocation");
            setOriginPrivacyConfirmed(false);
          }}
        />
      ) : null}

      {step === 2 ? (
        <NativeRouteModeStep value={travelMode} onChange={setTravelMode} />
      ) : null}

      {step === 3 ? (
        <div className="mt-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-black">Build the community route</h3>
              <p className="mt-1 text-sm text-[var(--ink-soft)]">
                Add guidance points on roads you want the route to use. MGM
                follows roads between those points.
              </p>
              <p className="mt-1 text-xs text-[var(--ink-soft)]">
                Add only important turns or stops—you do not need to mark every
                turn. Dragging finishes before MGM recalculates.
              </p>
            </div>
            {routePoints.length === 0 ? (
              <button
                type="button"
                onClick={setEndpointPoints}
                className={`${builderButtonClass} bg-[var(--navy)] text-white`}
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
              className={`${builderButtonClass} border border-[var(--line)]`}
            >
              Undo last change
            </button>
            <button
              type="button"
              disabled={routePoints.length === 0}
              onClick={() => pushPoints([])}
              className={`${builderButtonClass} border border-[var(--line)]`}
            >
              Clear route
            </button>
            <button
              type="button"
              onClick={setEndpointPoints}
              className={`${builderButtonClass} border border-[var(--line)]`}
            >
              Reset to endpoints
            </button>
            <dl className="grid grid-cols-2 gap-x-4 self-center text-xs text-[var(--ink-soft)]">
              <div>
                <dt className="font-normal">Selected points</dt>
                <dd className="font-black text-[var(--ink)]">
                  {routePoints.length}
                </dd>
              </div>
              <div>
                <dt className="font-normal">Guidance point limit</dt>
                <dd className="font-black text-[var(--ink)]">
                  {Math.max(0, routePoints.length - 2)}/
                  {MAX_NATIVE_ROUTE_INTERMEDIATE_WAYPOINTS}
                </dd>
              </div>
            </dl>
          </div>
          <WaypointListEditor
            points={routePoints}
            onRename={renamePoint}
            onChange={pushPoints}
            onGuidanceChange={changeGuidance}
          />
        </div>
      ) : null}

      {step === 4 ? (
        <NativeRouteDetailsStep
          value={{
            estimatedDurationMinutes,
            estimatedCostNpr,
            longJourney,
            bestTravelTime,
            accessibilityInfo,
            trafficWarning,
            roadConditionWarning,
            localTip,
            description,
          }}
          onChange={(next: NativeRouteDetailsValue) => {
            setEstimatedDurationMinutes(next.estimatedDurationMinutes);
            setEstimatedCostNpr(next.estimatedCostNpr);
            setLongJourney(next.longJourney);
            setBestTravelTime(next.bestTravelTime);
            setAccessibilityInfo(next.accessibilityInfo);
            setTrafficWarning(next.trafficWarning);
            setRoadConditionWarning(next.roadConditionWarning);
            setLocalTip(next.localTip);
            setDescription(next.description);
          }}
        />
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
                    {routePoint.guidanceNote ? (
                      <p className="mt-2 text-[var(--ink-soft)]">
                        <strong className="text-[var(--ink)]">
                          Contributor guidance:
                        </strong>{" "}
                        {routePoint.guidanceNote}
                      </p>
                    ) : null}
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
          {originFromGeolocation ? (
            <label className="mt-3 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm font-bold text-amber-950">
              <input
                type="checkbox"
                checked={originPrivacyConfirmed}
                onChange={(event) =>
                  setOriginPrivacyConfirmed(event.target.checked)
                }
                className="mt-1"
              />
              I understand that this origin point will become part of the public
              community route.
            </label>
          ) : null}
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
          className={`${builderButtonClass} border border-[var(--line)] bg-white`}
        >
          Back
        </button>
        {step < 4 ? (
          <button
            type="button"
            onClick={() => goToStep(step + 1)}
            className={`${builderButtonClass} bg-[var(--navy)] text-white`}
          >
            Continue
          </button>
        ) : step === 4 ? (
          <button
            type="button"
            onClick={beginReview}
            className={`${builderButtonClass} bg-[var(--navy)] text-white`}
          >
            Review Native Route
          </button>
        ) : (
          <button
            type="button"
            disabled={
              !confirmed ||
              busy ||
              (originFromGeolocation && !originPrivacyConfirmed)
            }
            onClick={() => void publish()}
            className={`${builderButtonClass} bg-[var(--crimson)] text-white`}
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
