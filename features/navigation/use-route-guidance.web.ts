"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";

import type { CurrentLocation } from "@/features/location/location-types";
import { useLiveLocation } from "@/features/location/use-live-location.web";

import { guidanceReducer, initialGuidanceState } from "./guidance-reducer";
import {
  guidanceRoutingLocationReducer,
  initialGuidanceRoutingLocationState,
} from "./guidance-routing";
import {
  evaluateGuidanceProgress,
  type GuidanceProgressPoint,
} from "./guidance-progress";

export function useRouteGuidance({
  initialLocation,
  routeId,
  points,
}: {
  initialLocation: CurrentLocation | null;
  routeId: string;
  points: GuidanceProgressPoint[];
}) {
  const [state, dispatch] = useReducer(guidanceReducer, initialGuidanceState);
  const [routingState, dispatchRoutingLocation] = useReducer(
    guidanceRoutingLocationReducer,
    initialGuidanceRoutingLocationState,
  );
  const live = useLiveLocation();
  const lastProcessedCaptureRef = useRef<number | null>(null);

  const start = useCallback(() => {
    lastProcessedCaptureRef.current = null;
    dispatch({ type: "GUIDANCE_STARTED" });
    live.start();
  }, [live]);

  const stop = useCallback(() => {
    live.stop();
    dispatch({ type: "STOPPED" });
  }, [live]);

  const pause = useCallback(() => {
    live.stop();
    dispatch({ type: "PAUSED" });
  }, [live]);

  useEffect(() => {
    if (live.error) {
      dispatch({ type: "ERROR_RECEIVED", message: live.error });
    }
  }, [live.error]);

  useEffect(() => {
    if (!live.latest) return;
    dispatchRoutingLocation({
      type: "POSITION_RECEIVED",
      location: live.latest,
      now: Date.now(),
      routeId,
    });
  }, [live.latest, routeId]);

  useEffect(() => {
    if (
      !live.latest ||
      lastProcessedCaptureRef.current === live.latest.capturedAt ||
      !["travelling-to-route-start", "following-community-route"].includes(
        state.phase,
      )
    ) {
      return;
    }
    lastProcessedCaptureRef.current = live.latest.capturedAt;
    const progress = evaluateGuidanceProgress({
      location: live.latest,
      points,
      nextPointIndex: state.nextPointIndex,
    });
    if (progress.reached === "route-start") {
      dispatch({ type: "ROUTE_START_REACHED" });
    } else if (progress.reached === "waypoint") {
      dispatch({
        type: "WAYPOINT_REACHED",
        pointIndex: state.nextPointIndex,
      });
    } else if (progress.reached === "destination") {
      dispatch({ type: "COMPLETED" });
      live.stop();
    }
  }, [live, points, state.nextPointIndex, state.phase]);

  const recalculateRouting = useCallback(() => {
    if (!live.latest) return;
    dispatchRoutingLocation({
      type: "POSITION_RECEIVED",
      location: live.latest,
      now: Date.now(),
      routeId,
      force: true,
    });
  }, [live.latest, routeId]);
  const progress = live.latest
    ? evaluateGuidanceProgress({
        location: live.latest,
        points,
        nextPointIndex: state.nextPointIndex,
      })
    : null;

  return {
    ...state,
    latestLocation: live.latest ?? initialLocation,
    routingLocation: routingState.location ?? initialLocation,
    accuracyMeters:
      live.latest?.accuracyMeters ?? initialLocation?.accuracyMeters ?? null,
    movement: live.movement,
    distanceToNextMeters: progress?.distanceMeters ?? null,
    watching: live.status === "watching",
    start,
    stop,
    pause,
    recalculateRouting,
  };
}
