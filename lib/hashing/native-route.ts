import type { NativeRoutePayload } from "@/features/native-routes/schema";

const encoder = new TextEncoder();

const normalizedPoint = (
  point: NativeRoutePayload["routePoints"][number],
  payloadVersion: NativeRoutePayload["payloadVersion"],
) =>
  payloadVersion === 1
    ? {
        label: point.label,
        behavior: point.behavior,
        coordinates: [
          Number(point.coordinates[0].toFixed(6)),
          Number(point.coordinates[1].toFixed(6)),
        ],
      }
    : {
        label: point.label,
        behavior: point.behavior,
        coordinates: [
          Number(point.coordinates[0].toFixed(6)),
          Number(point.coordinates[1].toFixed(6)),
        ],
        guidanceNote: point.guidanceNote,
      };

export function canonicalNativeRoutePayload(input: NativeRoutePayload) {
  return JSON.stringify({
    payloadVersion: input.payloadVersion,
    origin: {
      label: input.origin.label,
      placeId: input.origin.placeId,
      coordinates: input.origin.coordinates,
    },
    destination: {
      label: input.destination.label,
      placeId: input.destination.placeId,
      coordinates: input.destination.coordinates,
    },
    travelMode: input.travelMode,
    routePoints: input.routePoints.map((point) =>
      normalizedPoint(point, input.payloadVersion),
    ),
    estimatedDurationMinutes: input.estimatedDurationMinutes,
    estimatedCostNpr: input.estimatedCostNpr,
    longJourney: input.longJourney,
    bestTravelTime: input.bestTravelTime,
    accessibilityInfo: input.accessibilityInfo,
    trafficWarning: input.trafficWarning,
    roadConditionWarning: input.roadConditionWarning,
    localTip: input.localTip,
    description: input.description,
  });
}

export async function hashNativeRoutePayload(input: NativeRoutePayload) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    encoder.encode(canonicalNativeRoutePayload(input)),
  );
  return new Uint8Array(digest);
}

export async function hashNativeRoutePayloadHex(input: NativeRoutePayload) {
  const bytes = await hashNativeRoutePayload(input);
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
