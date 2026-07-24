import { describe, expect, it } from "vitest";

import type { CurrentLocation } from "@/features/location/location-types";

import {
  guidanceRoutingLocationReducer,
  initialGuidanceRoutingLocationState,
  shouldRefreshGuidanceRoute,
} from "./guidance-routing";

function location(longitude: number): CurrentLocation {
  return {
    coordinates: [longitude, 27.68],
    accuracyMeters: 15,
    altitudeMeters: null,
    altitudeAccuracyMeters: null,
    headingDegrees: null,
    speedMetersPerSecond: null,
    capturedAt: 1,
  };
}

describe("guidance routing update gate", () => {
  it("ignores GPS jitter and updates only after time plus movement", () => {
    const first = location(85.32);
    const jitter = location(85.32001);
    const moved = location(85.321);
    expect(
      shouldRefreshGuidanceRoute({
        previous: first,
        current: jitter,
        lastRequestedAt: 1_000,
        now: 20_000,
        routeChanged: false,
      }),
    ).toBe(false);
    expect(
      shouldRefreshGuidanceRoute({
        previous: first,
        current: moved,
        lastRequestedAt: 1_000,
        now: 10_000,
        routeChanged: false,
      }),
    ).toBe(false);
    expect(
      shouldRefreshGuidanceRoute({
        previous: first,
        current: moved,
        lastRequestedAt: 1_000,
        now: 20_000,
        routeChanged: false,
      }),
    ).toBe(true);
  });

  it("accepts first, route-changed, and explicit refreshes immediately", () => {
    const first = guidanceRoutingLocationReducer(
      initialGuidanceRoutingLocationState,
      {
        type: "POSITION_RECEIVED",
        location: location(85.32),
        now: 1,
        routeId: "route-a",
      },
    );
    const changed = guidanceRoutingLocationReducer(first, {
      type: "POSITION_RECEIVED",
      location: location(85.32001),
      now: 2,
      routeId: "route-b",
    });
    expect(changed.routeId).toBe("route-b");
    const forced = guidanceRoutingLocationReducer(changed, {
      type: "POSITION_RECEIVED",
      location: location(85.32002),
      now: 3,
      routeId: "route-b",
      force: true,
    });
    expect(forced.location?.coordinates[0]).toBe(85.32002);
  });
});
