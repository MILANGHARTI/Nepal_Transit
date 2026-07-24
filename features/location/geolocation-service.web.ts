import {
  GUIDANCE_GEOLOCATION_OPTIONS,
  ONE_SHOT_GEOLOCATION_OPTIONS,
} from "./geolocation-options";
import { LocationError, locationErrorMessage } from "./location-errors";
import { currentLocationSchema } from "./location-schema";
import type { CurrentLocation, LocationErrorCode } from "./location-types";

type LocationSuccess = (location: CurrentLocation) => void;
type LocationFailure = (error: LocationError) => void;

export function isGeolocationSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.geolocation?.getCurrentPosition === "function" &&
    typeof navigator.geolocation?.watchPosition === "function" &&
    typeof navigator.geolocation?.clearWatch === "function"
  );
}

export function isSecureLocationContext(): boolean {
  if (typeof window === "undefined") return false;
  return (
    typeof globalThis.isSecureContext !== "boolean" ||
    globalThis.isSecureContext
  );
}

function createLocationError(code: LocationErrorCode) {
  return new LocationError(code, locationErrorMessage(code));
}

function mapGeolocationError(error: GeolocationPositionError): LocationError {
  switch (error.code) {
    case 1:
      return createLocationError("permission-denied");
    case 2:
      return createLocationError("position-unavailable");
    case 3:
      return createLocationError("timeout");
    default:
      return createLocationError("unknown");
  }
}

function parseGeolocationPosition(
  position: GeolocationPosition,
): CurrentLocation {
  const parsed = currentLocationSchema.safeParse({
    coordinates: [position.coords.longitude, position.coords.latitude],
    accuracyMeters: position.coords.accuracy,
    altitudeMeters: position.coords.altitude,
    altitudeAccuracyMeters: position.coords.altitudeAccuracy,
    headingDegrees: position.coords.heading,
    speedMetersPerSecond: position.coords.speed,
    capturedAt: position.timestamp,
  });
  if (!parsed.success) {
    throw createLocationError("invalid-position");
  }
  return parsed.data;
}

function assertLocationAvailable() {
  if (!isSecureLocationContext()) {
    throw createLocationError("insecure-context");
  }
  if (!isGeolocationSupported()) {
    throw createLocationError("unsupported");
  }
}

export function requestCurrentLocation(
  options: PositionOptions = ONE_SHOT_GEOLOCATION_OPTIONS,
): Promise<CurrentLocation> {
  try {
    assertLocationAvailable();
  } catch (error) {
    return Promise.reject(error);
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        try {
          resolve(parseGeolocationPosition(position));
        } catch (error) {
          reject(error);
        }
      },
      (error) => reject(mapGeolocationError(error)),
      options,
    );
  });
}

export function stopLocationWatch(watchId: number): void {
  if (
    typeof navigator !== "undefined" &&
    typeof navigator.geolocation?.clearWatch === "function"
  ) {
    navigator.geolocation.clearWatch(watchId);
  }
}

export function startLocationWatch(
  onLocation: LocationSuccess,
  onError: LocationFailure,
  options: PositionOptions = GUIDANCE_GEOLOCATION_OPTIONS,
): () => void {
  assertLocationAvailable();
  let active = true;
  const watchId = navigator.geolocation.watchPosition(
    (position) => {
      if (!active) return;
      try {
        onLocation(parseGeolocationPosition(position));
      } catch (error) {
        onError(
          error instanceof LocationError
            ? error
            : createLocationError("invalid-position"),
        );
      }
    },
    (error) => {
      if (active) onError(mapGeolocationError(error));
    },
    options,
  );

  return () => {
    if (!active) return;
    active = false;
    stopLocationWatch(watchId);
  };
}
