"use client";

import dynamic from "next/dynamic";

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

      <MapLibreRouteMap {...props} />
    </div>
  );
}
