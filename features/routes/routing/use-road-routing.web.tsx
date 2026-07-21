"use client";

import { fixtureRoadPathForRequest } from "./fixture-routes-provider";
import {
  routingWaypointSchema,
  type RoadRoutingState,
  type RoutePath,
  type RoutingTravelMode,
  type RoutingWaypoint,
} from "./routing-types";

const unavailableMessage =
  "Road guidance is currently unavailable. MGM has kept the important points visible and has not drawn a direct line.";

export function useRoadRouting({
  routeId,
  points,
  mode,
  storedPath,
}: {
  routeId: string;
  points: RoutingWaypoint[];
  mode: RoutingTravelMode;
  storedPath?: RoutePath | null;
  debounceMs?: number;
}): RoadRoutingState {
  const parsedPoints = routingWaypointSchema.array().safeParse(points);
  if (!parsedPoints.success || parsedPoints.data.length < 2) {
    return {
      status: "idle",
      path: null,
      message: "Choose valid origin and destination points.",
    };
  }

  const request = {
    routeId,
    origin: parsedPoints.data[0]!,
    destination: parsedPoints.data.at(-1)!,
    intermediates: parsedPoints.data.slice(1, -1),
    mode,
  };
  const path =
    storedPath?.mode === mode
      ? storedPath
      : (fixtureRoadPathForRequest(request) ?? null);

  return path
    ? {
        status: "ready",
        path,
        message: "Stored road-following demonstration guidance is ready.",
      }
    : { status: "unavailable", path: null, message: unavailableMessage };
}
