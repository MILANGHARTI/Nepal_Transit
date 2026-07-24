import type { GuidanceEvent, GuidanceState } from "./guidance-types";

export const initialGuidanceState: GuidanceState = {
  phase: "idle",
  nextPointIndex: 0,
  offRouteConfidenceCount: 0,
  rejoinPointIndex: null,
  error: null,
  message: "Guidance is off.",
};

export function guidanceReducer(
  state: GuidanceState,
  event: GuidanceEvent,
): GuidanceState {
  switch (event.type) {
    case "LOCATION_READY":
      return state.phase === "acquiring-location"
        ? {
            ...state,
            phase: "ready",
            message: "Current location is ready.",
          }
        : state;
    case "GUIDANCE_STARTED":
      return {
        ...initialGuidanceState,
        phase: "travelling-to-route-start",
        message: "Go to route start.",
      };
    case "POSITION_UPDATED":
      return state;
    case "ROUTE_START_REACHED":
      return {
        ...state,
        phase: "following-community-route",
        nextPointIndex: Math.max(1, state.nextPointIndex),
        message: "Following community route.",
      };
    case "WAYPOINT_REACHED":
      return {
        ...state,
        phase:
          state.phase === "rejoining-route"
            ? "following-community-route"
            : state.phase,
        nextPointIndex: Math.max(state.nextPointIndex, event.pointIndex + 1),
        message: "Continue to the next important point.",
      };
    case "OFF_ROUTE_SAMPLE": {
      if (state.phase !== "following-community-route") return state;
      const confidence = event.confident
        ? state.offRouteConfidenceCount + 1
        : 0;
      return confidence >= 3
        ? {
            ...state,
            phase: "off-route",
            offRouteConfidenceCount: confidence,
            message: "You appear to have left the selected community route.",
          }
        : { ...state, offRouteConfidenceCount: confidence };
    }
    case "OFF_ROUTE_DETECTED":
      return {
        ...state,
        phase: "off-route",
        message: "You appear to have left the selected community route.",
      };
    case "REJOIN_REQUESTED":
      return {
        ...state,
        phase: "rejoining-route",
        nextPointIndex: event.pointIndex,
        rejoinPointIndex: event.pointIndex,
        offRouteConfidenceCount: 0,
        message: "Rejoin this route.",
      };
    case "ALTERNATIVE_REQUESTED":
    case "STOPPED":
      return initialGuidanceState;
    case "CONTINUE_WITHOUT_GUIDANCE":
    case "PAUSED":
      return {
        ...state,
        phase: "paused",
        rejoinPointIndex: null,
        message: "Guidance is paused.",
      };
    case "RESUMED":
      return {
        ...state,
        phase:
          state.nextPointIndex > 0
            ? "following-community-route"
            : "travelling-to-route-start",
        message:
          state.nextPointIndex > 0
            ? "Following community route."
            : "Go to route start.",
        rejoinPointIndex: null,
      };
    case "COMPLETED":
      return {
        ...state,
        phase: "completed",
        message: "Destination reached.",
      };
    case "ERROR_RECEIVED":
      return {
        ...state,
        phase: "error",
        error: event.message,
        message: event.message,
      };
  }
}
