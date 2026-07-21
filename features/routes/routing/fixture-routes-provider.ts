import {
  satdobatoKingsCollegeFixture,
  satdobatoKingsCollegeRoadPath,
} from "../fixtures/satdobato-kings-college";
import {
  routePathSchema,
  type RouteCoordinate,
  type RouteRequest,
} from "./routing-types";

function squaredDistance(left: RouteCoordinate, right: RouteCoordinate) {
  const longitudeScale = Math.cos(((left[1] + right[1]) / 2) * (Math.PI / 180));
  const longitude = (left[0] - right[0]) * longitudeScale;
  const latitude = left[1] - right[1];
  return longitude * longitude + latitude * latitude;
}

function near(left: RouteCoordinate, right: RouteCoordinate, metres = 250) {
  const degrees = metres / 111_320;
  return squaredDistance(left, right) <= degrees * degrees;
}

function intermediatesFollowStoredPath(request: RouteRequest) {
  let lastPathIndex = 0;
  return request.intermediates.every((waypoint) => {
    let match = -1;
    let closest = Number.POSITIVE_INFINITY;
    satdobatoKingsCollegeRoadPath.path.forEach((coordinate, index) => {
      if (index < lastPathIndex) return;
      const distance = squaredDistance(waypoint.coordinates, coordinate);
      if (distance < closest) {
        closest = distance;
        match = index;
      }
    });
    if (
      match < 0 ||
      !near(waypoint.coordinates, satdobatoKingsCollegeRoadPath.path[match]!)
    ) {
      return false;
    }
    lastPathIndex = match;
    return true;
  });
}

export function fixtureRoadPathForRequest(request: RouteRequest) {
  if (request.mode === "walking" || request.mode === "bicycle") return null;
  const fixtureOrigin = satdobatoKingsCollegeFixture.origin.coordinates;
  const fixtureDestination =
    satdobatoKingsCollegeFixture.destination.coordinates;
  if (
    !near(request.origin.coordinates, fixtureOrigin) ||
    !near(request.destination.coordinates, fixtureDestination) ||
    !intermediatesFollowStoredPath(request)
  ) {
    return null;
  }
  const motorbikeWarning =
    request.mode === "motorbike"
      ? "Motorbike-specific routing is unavailable in this Nepal configuration; showing the driving-road route."
      : null;
  return routePathSchema.parse({
    ...satdobatoKingsCollegeRoadPath,
    routeId: request.routeId,
    mode: request.mode,
    warnings: motorbikeWarning
      ? [motorbikeWarning, ...satdobatoKingsCollegeRoadPath.warnings]
      : satdobatoKingsCollegeRoadPath.warnings,
  });
}

export const fixtureRoutesProvider = {
  id: "fixture-osrm" as const,
  async computeRoute(request: RouteRequest) {
    return fixtureRoadPathForRequest(request);
  },
};
