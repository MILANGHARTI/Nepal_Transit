"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { requestCurrentLocation } from "./geolocation-service.web";
import { LocationError, locationErrorMessage } from "./location-errors";
import type {
  CurrentLocation,
  LocationErrorCode,
  LocationStatus,
} from "./location-types";

interface CurrentLocationState {
  status: LocationStatus;
  location: CurrentLocation | null;
  error: string | null;
}

const initialCurrentLocationState: CurrentLocationState = {
  status: "idle",
  location: null,
  error: null,
};

function statusForError(code: LocationErrorCode): LocationStatus {
  if (code === "permission-denied") return "denied";
  if (code === "unsupported") return "unsupported";
  return "error";
}

export interface UseCurrentLocationResult extends CurrentLocationState {
  request(): Promise<CurrentLocation | null>;
  retry(): Promise<CurrentLocation | null>;
  clear(): void;
}

export function useCurrentLocation(): UseCurrentLocationResult {
  const [state, setState] = useState(initialCurrentLocationState);
  const mountedRef = useRef(true);
  const generationRef = useRef(0);
  const inFlightRef = useRef<Promise<CurrentLocation | null> | null>(null);

  useEffect(
    () => () => {
      mountedRef.current = false;
      generationRef.current += 1;
      inFlightRef.current = null;
    },
    [],
  );

  const request = useCallback((): Promise<CurrentLocation | null> => {
    if (inFlightRef.current) return inFlightRef.current;

    const generation = ++generationRef.current;
    setState((current) => ({
      ...current,
      status: "loading",
      error: null,
    }));

    const pending = requestCurrentLocation()
      .then((location) => {
        if (mountedRef.current && generationRef.current === generation) {
          setState({ status: "ready", location, error: null });
        }
        return location;
      })
      .catch((cause: unknown) => {
        const code = cause instanceof LocationError ? cause.code : "unknown";
        if (mountedRef.current && generationRef.current === generation) {
          setState({
            status: statusForError(code),
            location: null,
            error: locationErrorMessage(code),
          });
        }
        return null;
      })
      .finally(() => {
        if (inFlightRef.current === pending) inFlightRef.current = null;
      });
    inFlightRef.current = pending;
    return pending;
  }, []);

  const clear = useCallback(() => {
    generationRef.current += 1;
    inFlightRef.current = null;
    setState(initialCurrentLocationState);
  }, []);

  return { ...state, request, retry: request, clear };
}
