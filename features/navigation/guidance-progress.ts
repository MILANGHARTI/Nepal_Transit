import { haversineDistanceMeters } from "@/features/location/location-distance";
import type { CurrentLocation } from "@/features/location/location-types";
import type { LocationCoordinate } from "@/features/location/location-schema";

export const GUIDANCE_BASE_REACH_METERS = 35;
export const GUIDANCE_MAX_ACCEPTED_ACCURACY_METERS = 120;
export const GUIDANCE_ACCURACY_MULTIPLIER = 1.25;

export interface GuidanceProgressPoint {
  id: string;
  label: string;
  coordinates: LocationCoordinate;
  guidanceNote?: string | null;
}

export interface GuidanceProgressResult {
  nextPointIndex: number;
  target: GuidanceProgressPoint | null;
  distanceMeters: number | null;
  effectiveThresholdMeters: number;
  readingAccepted: boolean;
  reached: "none" | "route-start" | "waypoint" | "destination";
}

export function effectiveReachThresholdMeters(accuracyMeters: number): number {
  return Math.max(
    GUIDANCE_BASE_REACH_METERS,
    accuracyMeters * GUIDANCE_ACCURACY_MULTIPLIER,
  );
}

export function evaluateGuidanceProgress({
  location,
  points,
  nextPointIndex,
}: {
  location: CurrentLocation;
  points: GuidanceProgressPoint[];
  nextPointIndex: number;
}): GuidanceProgressResult {
  const target = points[nextPointIndex] ?? null;
  const effectiveThresholdMeters = effectiveReachThresholdMeters(
    location.accuracyMeters,
  );
  if (!target) {
    return {
      nextPointIndex,
      target: null,
      distanceMeters: null,
      effectiveThresholdMeters,
      readingAccepted: true,
      reached: "destination",
    };
  }
  const distanceMeters = haversineDistanceMeters(
    location.coordinates,
    target.coordinates,
  );
  const readingAccepted =
    location.accuracyMeters <= GUIDANCE_MAX_ACCEPTED_ACCURACY_METERS;
  const reachedTarget =
    readingAccepted && distanceMeters <= effectiveThresholdMeters;
  const reached = !reachedTarget
    ? "none"
    : nextPointIndex === 0
      ? "route-start"
      : nextPointIndex === points.length - 1
        ? "destination"
        : "waypoint";

  return {
    nextPointIndex,
    target,
    distanceMeters,
    effectiveThresholdMeters,
    readingAccepted,
    reached,
  };
}
