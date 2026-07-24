import type { LocationCoordinate } from "./location-schema";

const EARTH_RADIUS_METERS = 6_371_008.8;

function degreesToRadians(value: number) {
  return (value * Math.PI) / 180;
}

export function haversineDistanceMeters(
  from: LocationCoordinate,
  to: LocationCoordinate,
): number {
  const [fromLongitude, fromLatitude] = from;
  const [toLongitude, toLatitude] = to;
  const latitudeDelta = degreesToRadians(toLatitude - fromLatitude);
  const longitudeDelta = degreesToRadians(toLongitude - fromLongitude);
  const fromLatitudeRadians = degreesToRadians(fromLatitude);
  const toLatitudeRadians = degreesToRadians(toLatitude);

  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(fromLatitudeRadians) *
      Math.cos(toLatitudeRadians) *
      Math.sin(longitudeDelta / 2) ** 2;

  return (
    2 *
    EARTH_RADIUS_METERS *
    Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
  );
}

export function formatLocationDistance(distanceMeters: number): string {
  if (!Number.isFinite(distanceMeters) || distanceMeters < 0) {
    return "Distance unavailable";
  }
  if (distanceMeters < 1_000) {
    return `${Math.round(distanceMeters)} m`;
  }
  const kilometers = distanceMeters / 1_000;
  return `${kilometers < 10 ? kilometers.toFixed(1) : Math.round(kilometers)} km`;
}

export function routeStartProximity(
  current: LocationCoordinate,
  routeStart: LocationCoordinate,
  nearbyThresholdMeters = 1_000,
) {
  const distanceMeters = haversineDistanceMeters(current, routeStart);
  return {
    distanceMeters,
    nearby: distanceMeters <= nearbyThresholdMeters,
  };
}

export function hasMovedAtLeast(
  previous: LocationCoordinate,
  current: LocationCoordinate,
  thresholdMeters: number,
): boolean {
  return haversineDistanceMeters(previous, current) >= thresholdMeters;
}
