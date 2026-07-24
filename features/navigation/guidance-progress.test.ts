import { describe, expect, it } from "vitest";

import type { CurrentLocation } from "@/features/location/location-types";

import {
  effectiveReachThresholdMeters,
  evaluateGuidanceProgress,
  type GuidanceProgressPoint,
} from "./guidance-progress";

const points: GuidanceProgressPoint[] = [
  { id: "start", label: "Route start", coordinates: [85.32, 27.68] },
  { id: "middle", label: "Gwarko", coordinates: [85.33, 27.69] },
  { id: "end", label: "Destination", coordinates: [85.34, 27.7] },
];

function location(
  coordinates: [number, number],
  accuracyMeters = 10,
): CurrentLocation {
  return {
    coordinates,
    accuracyMeters,
    altitudeMeters: null,
    altitudeAccuracyMeters: null,
    headingDegrees: null,
    speedMetersPerSecond: null,
    capturedAt: 1,
  };
}

describe("ordered community-route progress", () => {
  it("transitions through start, one waypoint, and destination in order", () => {
    expect(
      evaluateGuidanceProgress({
        location: location(points[0]!.coordinates),
        points,
        nextPointIndex: 0,
      }).reached,
    ).toBe("route-start");
    expect(
      evaluateGuidanceProgress({
        location: location(points[1]!.coordinates),
        points,
        nextPointIndex: 1,
      }).reached,
    ).toBe("waypoint");
    expect(
      evaluateGuidanceProgress({
        location: location(points[2]!.coordinates),
        points,
        nextPointIndex: 2,
      }).reached,
    ).toBe("destination");
  });

  it("accounts for useful accuracy without accepting poor readings", () => {
    expect(effectiveReachThresholdMeters(40)).toBe(50);
    const poor = evaluateGuidanceProgress({
      location: location(points[1]!.coordinates, 250),
      points,
      nextPointIndex: 1,
    });
    expect(poor.readingAccepted).toBe(false);
    expect(poor.reached).toBe("none");
  });

  it("cannot skip a distant intermediate point with a destination reading", () => {
    const result = evaluateGuidanceProgress({
      location: location(points[2]!.coordinates),
      points,
      nextPointIndex: 1,
    });
    expect(result.target?.id).toBe("middle");
    expect(result.reached).toBe("none");
    expect(result.nextPointIndex).toBe(1);
  });
});
