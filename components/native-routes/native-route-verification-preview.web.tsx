"use client";

import { useMemo } from "react";

import { RouteDirectionsPanel } from "@/components/maps/route-directions-panel";
import { RouteMap } from "@/components/maps/route-map";
import {
  travelModeLabels,
  type NativeRoute,
} from "@/features/native-routes/model";
import { normalizeCommunityTravelMode } from "@/features/routes/routing/route-normalization";
import { useRoadRouting } from "@/features/routes/routing/use-road-routing.web";

import { shortenWallet } from "@/features/claims/model";

export function NativeRouteVerificationPreviewWeb({
  route,
}: {
  route: NativeRoute;
}) {
  const normalizedMode = normalizeCommunityTravelMode(route.travelMode);
  const routingPoints = useMemo(
    () =>
      route.routePoints.map((point, index, points) => ({
        ...point,
        placeId:
          index === 0
            ? route.origin.placeId
            : index === points.length - 1
              ? route.destination.placeId
              : null,
        kind:
          index === 0
            ? ("origin" as const)
            : index === points.length - 1
              ? ("destination" as const)
              : ("waypoint" as const),
      })),
    [route],
  );
  const routing = useRoadRouting({
    routeId: route.id,
    points: routingPoints,
    mode: normalizedMode.mode,
  });

  return (
    <div className="mt-4">
      <RouteMap
        routes={[
          {
            id: route.id,
            name: `${route.origin.label} to ${route.destination.label}`,
            color: "#A76516",
            points: routingPoints,
            path: routing.path?.path ?? null,
            pathSource: routing.path?.provider ?? null,
            isCommunityRoute: true,
          },
        ]}
        label={`Proposed route from ${route.origin.label} to ${route.destination.label}`}
        className="min-h-[18rem]"
      />
      <div className="mt-4">
        <RouteDirectionsPanel
          origin={route.origin.label}
          destination={route.destination.label}
          mode={normalizedMode.mode}
          routing={routing}
          title="Verification road guidance"
        />
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-lg bg-white p-3">
          <dt className="text-[var(--ink-soft)]">Payload version</dt>
          <dd className="mt-1 font-black">Version {route.payloadVersion}</dd>
        </div>
        <div className="rounded-lg bg-white p-3">
          <dt className="text-[var(--ink-soft)]">Proposal status</dt>
          <dd className="mt-1 font-black">{route.status}</dd>
        </div>
        <div className="rounded-lg bg-white p-3">
          <dt className="text-[var(--ink-soft)]">Estimated trip</dt>
          <dd className="mt-1 font-black">
            {route.estimatedDurationMinutes} min · NPR {route.estimatedCostNpr}
          </dd>
        </div>
        <div className="rounded-lg bg-white p-3">
          <dt className="text-[var(--ink-soft)]">Submitter</dt>
          <dd className="mt-1 font-black">
            {shortenWallet(route.submitterWallet)} · reputation{" "}
            {route.submitterReputation}
          </dd>
        </div>
      </dl>

      <div className="mt-4 rounded-lg bg-white p-3 text-xs">
        <p className="font-black">Route-wide contributor guidance</p>
        <p className="mt-1 text-[var(--ink-soft)]">
          {route.description ?? "No general route description provided."}
        </p>
        <p className="mt-2 text-[var(--ink-soft)]">
          Local tip: {route.localTip ?? "None provided"}
        </p>
      </div>

      <h4 className="mt-4 text-xs font-black">Ordered contributor points</h4>
      <ol className="mt-2 grid gap-2 text-xs">
        {route.routePoints.map((point, index, points) => (
          <li key={point.id} className="flex gap-2 rounded-lg bg-white p-3">
            <strong>{index + 1}.</strong>
            <span>
              <strong>
                {index === 0
                  ? "Origin"
                  : index === points.length - 1
                    ? "Destination"
                    : "Guidance point"}
                : {point.label}
              </strong>{" "}
              · {point.behavior}
              {point.guidanceNote ? (
                <span className="mt-1 block text-[var(--ink-soft)]">
                  Contributor guidance: {point.guidanceNote}
                </span>
              ) : null}
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-3 rounded-lg border border-[var(--line)] bg-white p-3">
        <p className="text-xs font-black">Verification history</p>
        {route.verifications.length > 0 ? (
          <ul className="mt-2 grid gap-1 text-xs text-[var(--ink-soft)]">
            {route.verifications.map((verification) => (
              <li key={`${verification.wallet}:${verification.createdAt}`}>
                {shortenWallet(verification.wallet)} · {verification.choice} ·
                weight {verification.weight}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-xs text-[var(--ink-soft)]">
            No indexed verification records yet.
          </p>
        )}
      </div>
      <p className="mt-3 text-xs text-[var(--ink-soft)]">
        Travel type: {travelModeLabels[route.travelMode]}. Verification remains
        route-level; point guidance is context, not a separate on-chain vote.
      </p>
    </div>
  );
}
