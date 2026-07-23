import { z } from "zod";

export const routeCoordinateSchema = z.tuple([
  z.number().finite().min(-180).max(180),
  z.number().finite().min(-90).max(90),
]);

export const communityTravelModeSchema = z.enum([
  "walking",
  "bicycle",
  "motorbike",
  "car",
  "bus",
  "microbus",
  "tempo",
  "mixed",
]);

export const routingTravelModeSchema = z.enum([
  "walking",
  "bicycle",
  "motorbike",
  "car",
]);

export const waypointBehaviorSchema = z.enum(["pass-through", "stop"]);
export const routePointKindSchema = z.enum([
  "origin",
  "destination",
  "waypoint",
  "public-stop",
]);

export const routingWaypointSchema = z.object({
  id: z.string().trim().min(1).max(80),
  label: z.string().trim().min(1).max(140),
  coordinates: routeCoordinateSchema,
  placeId: z.string().trim().min(1).max(512).nullable().default(null),
  behavior: waypointBehaviorSchema.default("stop"),
  kind: routePointKindSchema.default("waypoint"),
});

export const routeStepSchema = z.object({
  id: z.string().min(1).max(120),
  instruction: z.string().min(1).max(500),
  distanceMeters: z.number().finite().nonnegative(),
  durationSeconds: z.number().finite().nonnegative(),
  maneuver: z.string().max(120).nullable(),
});

export const routeLegSchema = z.object({
  id: z.string().min(1).max(120),
  startLabel: z.string().min(1).max(140),
  endLabel: z.string().min(1).max(140),
  distanceMeters: z.number().finite().nonnegative(),
  durationSeconds: z.number().finite().nonnegative(),
  steps: z.array(routeStepSchema).max(300),
});

export const routeBoundsSchema = z.object({
  southWest: routeCoordinateSchema,
  northEast: routeCoordinateSchema,
});

export const routePathSchema = z.object({
  routeId: z.string().min(1).max(160).nullable(),
  provider: z.enum(["google", "osrm", "fixture-osrm"]),
  mode: routingTravelModeSchema,
  path: z.array(routeCoordinateSchema).min(2).max(20_000),
  bounds: routeBoundsSchema,
  distanceMeters: z.number().finite().positive(),
  durationSeconds: z.number().finite().positive(),
  legs: z.array(routeLegSchema).min(1).max(20),
  warnings: z.array(z.string().min(1).max(500)).max(20),
  attribution: z.object({
    label: z.string().min(1).max(240),
    url: z.string().url(),
    license: z.string().min(1).max(120).nullable(),
  }),
  guidanceLabel: z.string().min(1).max(240),
  fixtureVersion: z.string().min(1).max(40).nullable(),
  demonstration: z.boolean(),
});

export const routingStatusSchema = z.enum([
  "idle",
  "loading",
  "ready",
  "unavailable",
  "error",
]);

export type RouteCoordinate = z.infer<typeof routeCoordinateSchema>;
export type CommunityTravelMode = z.infer<typeof communityTravelModeSchema>;
export type RoutingTravelMode = z.infer<typeof routingTravelModeSchema>;
export type WaypointBehavior = z.infer<typeof waypointBehaviorSchema>;
export type RoutePointKind = z.infer<typeof routePointKindSchema>;
export type RoutingWaypoint = z.infer<typeof routingWaypointSchema>;
export type RouteStep = z.infer<typeof routeStepSchema>;
export type RouteLeg = z.infer<typeof routeLegSchema>;
export type RouteBounds = z.infer<typeof routeBoundsSchema>;
export type RoutePath = z.infer<typeof routePathSchema>;
export type RoutingStatus = z.infer<typeof routingStatusSchema>;

export interface RouteRequest {
  routeId: string;
  origin: RoutingWaypoint;
  destination: RoutingWaypoint;
  intermediates: RoutingWaypoint[];
  mode: RoutingTravelMode;
}

export interface RoadRoutingState {
  status: RoutingStatus;
  path: RoutePath | null;
  message: string;
}
