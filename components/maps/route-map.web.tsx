"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

import { browserGoogleMapsConfiguration } from "./map-config";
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

const GoogleRouteMap = dynamic(
  () =>
    import("./google-route-map.web").then((module) => module.GoogleRouteMapWeb),
  {
    ssr: false,
    loading: () => <MapLoadingState label="Loading Google route map" />,
  },
);

export function RouteMapWeb(props: RouteMapProps) {
  const configuration = browserGoogleMapsConfiguration();
  const [googleFailure, setGoogleFailure] = useState<string | null>(null);
  const useGoogle = configuration.state === "ready" && !googleFailure;

  return (
    <div>
      {configuration.state === "disabled" ? (
        <MapErrorState
          compact
          title="MapLibre fallback active"
          detail="Google Maps is disabled. Community route points and the open-source fallback remain available."
        />
      ) : configuration.state === "missing-key" ? (
        <MapErrorState
          compact
          title="Google Maps configuration missing"
          detail="No valid browser API key is configured, so MGM is using its MapLibre fallback."
        />
      ) : googleFailure ? (
        <MapErrorState
          compact
          title="Google Maps could not load"
          detail={`${googleFailure} MGM switched to MapLibre; route details remain available.`}
        />
      ) : configuration.usingDemoMapId ? (
        <MapErrorState
          compact
          title="Google Maps demo map ID"
          detail="A browser key is configured, but no production map ID is set. Configure a restricted map ID before public release."
        />
      ) : null}

      {useGoogle ? (
        <GoogleRouteMap
          {...props}
          apiKey={configuration.apiKey}
          mapId={configuration.mapId}
          onProviderError={(message) => setGoogleFailure(message)}
        />
      ) : (
        <MapLibreRouteMap {...props} />
      )}
    </div>
  );
}
