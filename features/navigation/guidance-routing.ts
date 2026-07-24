import { hasMovedAtLeast } from "@/features/location/location-distance";
import type { CurrentLocation } from "@/features/location/location-types";

export const GUIDANCE_ROUTING_MIN_INTERVAL_MS = 15_000;
export const GUIDANCE_ROUTING_MIN_MOVEMENT_METERS = 35;

export interface GuidanceRoutingLocationState {
  location: CurrentLocation | null;
  lastRequestedAt: number | null;
  routeId: string | null;
}

export interface GuidanceRoutingLocationEvent {
  type: "POSITION_RECEIVED";
  location: CurrentLocation;
  now: number;
  routeId: string;
  force?: boolean;
}

export const initialGuidanceRoutingLocationState: GuidanceRoutingLocationState =
  {
    location: null,
    lastRequestedAt: null,
    routeId: null,
  };

export function shouldRefreshGuidanceRoute({
  previous,
  current,
  lastRequestedAt,
  now,
  routeChanged,
  force = false,
  minimumIntervalMs = GUIDANCE_ROUTING_MIN_INTERVAL_MS,
  minimumMovementMeters = GUIDANCE_ROUTING_MIN_MOVEMENT_METERS,
}: {
  previous: CurrentLocation | null;
  current: CurrentLocation;
  lastRequestedAt: number | null;
  now: number;
  routeChanged: boolean;
  force?: boolean;
  minimumIntervalMs?: number;
  minimumMovementMeters?: number;
}): boolean {
  if (force || routeChanged || !previous || lastRequestedAt === null) {
    return true;
  }
  if (now - lastRequestedAt < minimumIntervalMs) return false;
  return hasMovedAtLeast(
    previous.coordinates,
    current.coordinates,
    minimumMovementMeters,
  );
}

export function guidanceRoutingLocationReducer(
  state: GuidanceRoutingLocationState,
  event: GuidanceRoutingLocationEvent,
): GuidanceRoutingLocationState {
  if (
    !shouldRefreshGuidanceRoute({
      previous: state.location,
      current: event.location,
      lastRequestedAt: state.lastRequestedAt,
      now: event.now,
      routeChanged: state.routeId !== event.routeId,
      force: event.force ?? false,
    })
  ) {
    return state;
  }
  return {
    location: event.location,
    lastRequestedAt: event.now,
    routeId: event.routeId,
  };
}
