"use client";

import { useCallback, useEffect, useReducer } from "react";

import type { CurrentLocation } from "@/features/location/location-types";
import { useLiveLocation } from "@/features/location/use-live-location.web";

import { guidanceReducer, initialGuidanceState } from "./guidance-reducer";
import {
  guidanceRoutingLocationReducer,
  initialGuidanceRoutingLocationState,
} from "./guidance-routing";

export function useRouteGuidance({
  initialLocation,
  routeId,
}: {
  initialLocation: CurrentLocation | null;
  routeId: string;
}) {
  const [state, dispatch] = useReducer(guidanceReducer, initialGuidanceState);
  const [routingState, dispatchRoutingLocation] = useReducer(
    guidanceRoutingLocationReducer,
    initialGuidanceRoutingLocationState,
  );
  const live = useLiveLocation();

  const start = useCallback(() => {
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

  return {
    ...state,
    latestLocation: live.latest ?? initialLocation,
    routingLocation: routingState.location ?? initialLocation,
    accuracyMeters:
      live.latest?.accuracyMeters ?? initialLocation?.accuracyMeters ?? null,
    movement: live.movement,
    watching: live.status === "watching",
    start,
    stop,
    pause,
    recalculateRouting,
  };
}
