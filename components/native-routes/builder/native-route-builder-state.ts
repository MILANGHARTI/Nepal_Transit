import type { SelectedLocation } from "@/components/maps/location-selector.web";
import type {
  NativeRouteCoordinate,
  NativeRoutePoint,
} from "@/features/native-routes/schema";

export const builderInputClass =
  "mt-2 min-h-12 w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--navy)]";

export const builderButtonClass =
  "inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-3 text-sm font-black disabled:cursor-not-allowed disabled:opacity-45";

export const emptyBuilderLocation: SelectedLocation = {
  label: "",
  placeId: null,
  coordinates: null,
};

export function nativeRouteSlugPart(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("en")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 36);
}

export function createNativeRoutePoint(
  id: string,
  label: string,
  coordinates: NativeRouteCoordinate,
  behavior: NativeRoutePoint["behavior"] = "stop",
): NativeRoutePoint {
  return { id, label, coordinates, behavior, guidanceNote: null };
}

export function createEndpointPoints(
  origin: SelectedLocation,
  destination: SelectedLocation,
): NativeRoutePoint[] {
  if (!origin.coordinates || !destination.coordinates) return [];
  return [
    createNativeRoutePoint(
      "native-origin",
      origin.label,
      origin.coordinates,
      "stop",
    ),
    createNativeRoutePoint(
      "native-destination",
      destination.label,
      destination.coordinates,
      "stop",
    ),
  ];
}
