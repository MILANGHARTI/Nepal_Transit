"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";

import { startLocationWatch } from "./geolocation-service.web";
import {
  initialLiveLocationState,
  liveLocationReducer,
  type LiveLocationState,
} from "./live-location-reducer";
import { LocationError, locationErrorMessage } from "./location-errors";

export interface UseLiveLocationResult extends LiveLocationState {
  start(): void;
  stop(): void;
}

export function useLiveLocation(): UseLiveLocationResult {
  const [state, dispatch] = useReducer(
    liveLocationReducer,
    initialLiveLocationState,
  );
  const cleanupRef = useRef<(() => void) | null>(null);
  const sessionRef = useRef(0);

  const stop = useCallback(() => {
    sessionRef.current += 1;
    cleanupRef.current?.();
    cleanupRef.current = null;
    dispatch({ type: "STOPPED" });
  }, []);

  const start = useCallback(() => {
    if (cleanupRef.current) return;
    const session = ++sessionRef.current;
    dispatch({ type: "STARTED" });
    try {
      cleanupRef.current = startLocationWatch(
        (location) => {
          if (sessionRef.current !== session) return;
          dispatch({
            type: "POSITION_RECEIVED",
            location,
            acceptedAt: Date.now(),
          });
        },
        (error) => {
          if (sessionRef.current !== session) return;
          dispatch({ type: "ERROR_RECEIVED", message: error.message });
        },
      );
    } catch (cause) {
      const code = cause instanceof LocationError ? cause.code : "unknown";
      dispatch({
        type: "ERROR_RECEIVED",
        message: locationErrorMessage(code),
      });
    }
  }, []);

  useEffect(
    () => () => {
      sessionRef.current += 1;
      cleanupRef.current?.();
      cleanupRef.current = null;
    },
    [],
  );

  return { ...state, start, stop };
}
