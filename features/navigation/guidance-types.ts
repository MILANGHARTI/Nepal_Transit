export type GuidancePhase =
  | "idle"
  | "acquiring-location"
  | "ready"
  | "travelling-to-route-start"
  | "following-community-route"
  | "off-route"
  | "paused"
  | "completed"
  | "error";

export interface GuidanceState {
  phase: GuidancePhase;
  nextPointIndex: number;
  offRouteConfidenceCount: number;
  error: string | null;
  message: string;
}

export type GuidanceEvent =
  | { type: "LOCATION_READY" }
  | { type: "GUIDANCE_STARTED" }
  | { type: "POSITION_UPDATED" }
  | { type: "ROUTE_START_REACHED" }
  | { type: "WAYPOINT_REACHED"; pointIndex: number }
  | { type: "OFF_ROUTE_DETECTED" }
  | { type: "REJOIN_REQUESTED" }
  | { type: "ALTERNATIVE_REQUESTED" }
  | { type: "CONTINUE_WITHOUT_GUIDANCE" }
  | { type: "PAUSED" }
  | { type: "RESUMED" }
  | { type: "STOPPED" }
  | { type: "COMPLETED" }
  | { type: "ERROR_RECEIVED"; message: string };
