import { describe, expect, it } from "vitest";

import type { CurrentLocation } from "@/features/location/location-types";

import {
  hasOffRouteConfidence,
  isConfidentOffRouteSample,
  nearestDistanceToRouteMeters,
  nearestUsefulRoutePointIndex,
} from "./off-route";

const route = [
  [85.32, 27.68],
  [85.33, 27.69],
  [85.34, 27.7],
] as [number, number][];

function location(
  coordinates: [number, number],
  accuracyMeters = 15,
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

describe("off-route confidence", () => {
  it("calculates nearest polyline distance without a large dependency", () => {
    expect(nearestDistanceToRouteMeters([85.325, 27.685], route)).toBeLessThan(
      5,
    );
    expect(nearestDistanceToRouteMeters([85.36, 27.72], route)).toBeGreaterThan(
      2_000,
    );
  });

  it("requires three accurate confident samples and rejects GPS noise", () => {
    expect(hasOffRouteConfidence([true])).toBe(false);
    expect(hasOffRouteConfidence([true, true, false, true])).toBe(false);
    expect(hasOffRouteConfidence([false, true, true, true])).toBe(true);
    expect(isConfidentOffRouteSample(200, 20)).toBe(true);
    expect(isConfidentOffRouteSample(200, 120)).toBe(false);
  });

  it("chooses a useful future rejoin point", () => {
    expect(
      nearestUsefulRoutePointIndex(
        location([85.339, 27.699]),
        route.map((coordinates) => ({ coordinates })),
        1,
      ),
    ).toBe(2);
  });
});
