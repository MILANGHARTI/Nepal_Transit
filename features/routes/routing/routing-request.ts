import { z } from "zod";

import {
  routingTravelModeSchema,
  routingWaypointSchema,
  type RouteRequest,
} from "./routing-types";

export const routingRequestSchema = z
  .object({
    routeId: z.string().trim().min(1).max(160),
    origin: routingWaypointSchema,
    destination: routingWaypointSchema,
    intermediates: z.array(routingWaypointSchema).max(10),
    mode: routingTravelModeSchema,
  })
  .superRefine((request, context) => {
    if (
      request.origin.coordinates[0] === request.destination.coordinates[0] &&
      request.origin.coordinates[1] === request.destination.coordinates[1]
    ) {
      context.addIssue({
        code: "custom",
        path: ["destination", "coordinates"],
        message: "Routing endpoints must be different.",
      });
    }
  });

function roundedCoordinate(value: number) {
  return Number(value.toFixed(6));
}

export function routingRequestKey(request: RouteRequest) {
  return JSON.stringify({
    mode: request.mode,
    points: [request.origin, ...request.intermediates, request.destination].map(
      (point) => ({
        coordinates: point.coordinates.map(roundedCoordinate),
        behavior: point.behavior,
      }),
    ),
  });
}
