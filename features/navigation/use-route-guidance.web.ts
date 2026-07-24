"use client";

import { useCallback, useEffect, useReducer } from "react";

import type { CurrentLocation } from "@/features/location/location-types";
import { useLiveLocation } from "@/features/location/use-live-location.web";

import { guidanceReducer, initialGuidanceState } from "./guidance-reducer";

export function useRouteGuidance(initialLocation: CurrentLocation | null) {
  const [state, dispatch] = useReducer(guidanceReducer, initialGuidanceState);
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

  return {
    ...state,
    latestLocation: live.latest ?? initialLocation,
    accuracyMeters:
      live.latest?.accuracyMeters ?? initialLocation?.accuracyMeters ?? null,
    movement: live.movement,
    watching: live.status === "watching",
    start,
    stop,
    pause,
  };
}
