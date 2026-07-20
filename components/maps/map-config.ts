export type GoogleMapsConfiguration =
  | { state: "disabled" }
  | { state: "missing-key" }
  | {
      state: "ready";
      apiKey: string;
      mapId: string;
      usingDemoMapId: boolean;
    };

export function resolveGoogleMapsConfiguration(environment: {
  enabled: string | undefined;
  apiKey: string | undefined;
  mapId: string | undefined;
}): GoogleMapsConfiguration {
  if (environment.enabled?.trim().toLowerCase() !== "true") {
    return { state: "disabled" };
  }
  const apiKey = environment.apiKey?.trim();
  if (!apiKey || apiKey.length < 20) return { state: "missing-key" };
  const configuredMapId = environment.mapId?.trim();
  return {
    state: "ready",
    apiKey,
    mapId: configuredMapId || "DEMO_MAP_ID",
    usingDemoMapId: !configuredMapId,
  };
}

export function browserGoogleMapsConfiguration() {
  return resolveGoogleMapsConfiguration({
    enabled: process.env.NEXT_PUBLIC_GOOGLE_MAPS_ENABLED,
    apiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY,
    mapId: process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID,
  });
}
