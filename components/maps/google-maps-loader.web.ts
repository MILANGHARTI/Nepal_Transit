import {
  importLibrary,
  setOptions,
  type LibraryMap,
} from "@googlemaps/js-api-loader";

let configuredKey: string | null = null;

function configure(apiKey: string, mapId: string) {
  if (configuredKey && configuredKey !== apiKey) {
    throw new Error(
      "Google Maps was already initialized with different browser credentials.",
    );
  }
  if (configuredKey) return;
  setOptions({
    key: apiKey,
    v: "weekly",
    language: "en",
    region: "NP",
    authReferrerPolicy: "origin",
    mapIds: [mapId],
  });
  configuredKey = apiKey;
}

export async function loadGoogleMapsLibraries(
  apiKey: string,
  mapId: string,
): Promise<{
  maps: LibraryMap["maps"];
  marker: LibraryMap["marker"];
}> {
  configure(apiKey, mapId);
  const [maps, marker] = await Promise.all([
    importLibrary("maps"),
    importLibrary("marker"),
  ]);
  return { maps, marker };
}

export async function loadGooglePlacesLibrary(apiKey: string, mapId: string) {
  configure(apiKey, mapId);
  return importLibrary("places");
}
