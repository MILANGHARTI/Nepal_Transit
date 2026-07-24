import { haversineDistanceMeters } from "@/features/location/location-distance";
import type { LocationCoordinate } from "@/features/location/location-schema";
import type { CurrentLocation } from "@/features/location/location-types";

export const OFF_ROUTE_REQUIRED_SAMPLES = 3;
export const OFF_ROUTE_BASE_THRESHOLD_METERS = 60;
export const OFF_ROUTE_MAX_ACCURACY_METERS = 80;

function localMetres(
  coordinate: LocationCoordinate,
  latitudeReference: number,
): [number, number] {
  return [
    coordinate[0] * 111_320 * Math.cos((latitudeReference * Math.PI) / 180),
    coordinate[1] * 111_132,
  ];
}

export function distanceToRouteSegmentMeters(
  point: LocationCoordinate,
  start: LocationCoordinate,
  end: LocationCoordinate,
): number {
  const latitudeReference = (point[1] + start[1] + end[1]) / 3;
  const [px, py] = localMetres(point, latitudeReference);
  const [ax, ay] = localMetres(start, latitudeReference);
  const [bx, by] = localMetres(end, latitudeReference);
  const dx = bx - ax;
  const dy = by - ay;
  if (dx === 0 && dy === 0) return Math.hypot(px - ax, py - ay);
  const projection = Math.max(
    0,
    Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)),
  );
  return Math.hypot(px - (ax + projection * dx), py - (ay + projection * dy));
}

export function nearestDistanceToRouteMeters(
  point: LocationCoordinate,
  path: LocationCoordinate[],
): number {
  if (path.length === 0) return Number.POSITIVE_INFINITY;
  if (path.length === 1) return haversineDistanceMeters(point, path[0]!);
  let nearest = Number.POSITIVE_INFINITY;
  for (let index = 1; index < path.length; index += 1) {
    nearest = Math.min(
      nearest,
      distanceToRouteSegmentMeters(point, path[index - 1]!, path[index]!),
    );
  }
  return nearest;
}

export function isConfidentOffRouteSample(
  distanceMeters: number,
  accuracyMeters: number,
): boolean {
  if (
    !Number.isFinite(distanceMeters) ||
    accuracyMeters > OFF_ROUTE_MAX_ACCURACY_METERS
  ) {
    return false;
  }
  return (
    distanceMeters >
    Math.max(OFF_ROUTE_BASE_THRESHOLD_METERS, accuracyMeters * 2)
  );
}

export function hasOffRouteConfidence(samples: boolean[]): boolean {
  return (
    samples.length >= OFF_ROUTE_REQUIRED_SAMPLES &&
    samples.slice(-OFF_ROUTE_REQUIRED_SAMPLES).every(Boolean)
  );
}

export function nearestUsefulRoutePointIndex(
  location: CurrentLocation,
  points: Array<{ coordinates: LocationCoordinate }>,
  fromIndex: number,
): number {
  let nearestIndex = Math.min(Math.max(0, fromIndex), points.length - 1);
  let nearestDistance = Number.POSITIVE_INFINITY;
  for (let index = nearestIndex; index < points.length; index += 1) {
    const point = points[index];
    if (!point) continue;
    const distance = haversineDistanceMeters(
      location.coordinates,
      point.coordinates,
    );
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = index;
    }
  }
  return nearestIndex;
}
