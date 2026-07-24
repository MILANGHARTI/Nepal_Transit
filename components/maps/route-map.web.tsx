"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

import { MapErrorState } from "./map-error-state";
import { MapLoadingState } from "./map-loading-state";
import type { RouteMapProps } from "./map-types";

const MapLibreRouteMap = dynamic(
  () =>
    import("./maplibre-route-map.web").then(
      (module) => module.MapLibreRouteMapWeb,
    ),
  {
    ssr: false,
    loading: () => <MapLoadingState label="Loading MapLibre route map" />,
  },
);

export function RouteMapWeb(props: RouteMapProps) {
  const [localRecenterRequestId, setLocalRecenterRequestId] = useState(0);
  const hasDrawableRoadPath = props.routes.some(
    (route) => route.path && route.path.length >= 2,
  );

  return (
    <div>
      {props.showRoadGuidanceStatus !== false && !hasDrawableRoadPath ? (
        <MapErrorState
          compact
          title="Road guidance unavailable"
          detail="Important points remain visible, but MGM has not connected them with a misleading straight line."
        />
      ) : null}

      {props.currentLocation ? (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-sm">
          <p role="status" aria-live="polite">
            <strong>You are here</strong>
            {props.showAccuracy !== false
              ? ` · Accuracy: approximately ${Math.round(props.currentLocation.accuracyMeters)} m`
              : ""}
          </p>
          <button
            type="button"
            onClick={() => {
              setLocalRecenterRequestId((value) => value + 1);
              props.onFollowCurrentLocationChange?.(true);
            }}
            className="min-h-11 rounded-lg border border-blue-300 bg-white px-3 text-xs font-black text-[var(--navy)]"
            aria-label="Recenter map on your current location"
          >
            Recenter
          </button>
        </div>
      ) : null}

      <MapLibreRouteMap
        {...props}
        recenterRequestId={
          (props.recenterRequestId ?? 0) + localRecenterRequestId
        }
      />
    </div>
  );
}
