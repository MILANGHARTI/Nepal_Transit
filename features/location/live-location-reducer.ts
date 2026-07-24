import { hasMovedAtLeast } from "./location-distance";
import type { CurrentLocation, GuidanceLocationSample } from "./location-types";

export type LiveLocationStatus = "idle" | "watching" | "error";
export type MovementStatus = "unknown" | "stationary" | "moving";

export interface LiveLocationState {
  status: LiveLocationStatus;
  latest: CurrentLocation | null;
  previous: CurrentLocation | null;
  recentSamples: GuidanceLocationSample[];
  movement: MovementStatus;
  error: string | null;
}

export type LiveLocationEvent =
  | { type: "STARTED" }
  | { type: "POSITION_RECEIVED"; location: CurrentLocation; acceptedAt: number }
  | { type: "ERROR_RECEIVED"; message: string }
  | { type: "STOPPED" };

export const initialLiveLocationState: LiveLocationState = {
  status: "idle",
  latest: null,
  previous: null,
  recentSamples: [],
  movement: "unknown",
  error: null,
};

const MAX_RECENT_SAMPLES = 3;
const MOVEMENT_THRESHOLD_METERS = 5;

export function liveLocationReducer(
  state: LiveLocationState,
  event: LiveLocationEvent,
): LiveLocationState {
  switch (event.type) {
    case "STARTED":
      return { ...state, status: "watching", error: null };
    case "POSITION_RECEIVED": {
      const previous = state.latest;
      const movement = previous
        ? hasMovedAtLeast(
            previous.coordinates,
            event.location.coordinates,
            MOVEMENT_THRESHOLD_METERS,
          )
          ? "moving"
          : "stationary"
        : "unknown";
      return {
        status: "watching",
        latest: event.location,
        previous,
        recentSamples: [
          ...state.recentSamples,
          { location: event.location, acceptedAt: event.acceptedAt },
        ].slice(-MAX_RECENT_SAMPLES),
        movement,
        error: null,
      };
    }
    case "ERROR_RECEIVED":
      return { ...state, status: "error", error: event.message };
    case "STOPPED":
      return initialLiveLocationState;
  }
}
