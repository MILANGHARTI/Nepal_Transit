import type { LocationCoordinate } from "./location-schema";

export type LocationPermissionState =
  "granted" | "prompt" | "denied" | "unavailable";

export type LocationStatus =
  "idle" | "loading" | "ready" | "denied" | "unsupported" | "error";

export type LocationErrorCode =
  | "permission-denied"
  | "position-unavailable"
  | "timeout"
  | "unsupported"
  | "insecure-context"
  | "invalid-position"
  | "unknown";

export interface CurrentLocation {
  coordinates: LocationCoordinate;
  accuracyMeters: number;
  altitudeMeters: number | null;
  altitudeAccuracyMeters: number | null;
  headingDegrees: number | null;
  speedMetersPerSecond: number | null;
  capturedAt: number;
}

export interface LocationPreference {
  enabled: boolean;
}

export interface GuidanceLocationSample {
  location: CurrentLocation;
  acceptedAt: number;
}
