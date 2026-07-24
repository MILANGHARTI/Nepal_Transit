import { describe, expect, it } from "vitest";

import type { CurrentLocation } from "./location-types";
import {
  initialLiveLocationState,
  liveLocationReducer,
} from "./live-location-reducer";

function sample(longitude: number, capturedAt: number): CurrentLocation {
  return {
    coordinates: [longitude, 27.681],
    accuracyMeters: 12,
    altitudeMeters: null,
    altitudeAccuracyMeters: null,
    headingDegrees: null,
    speedMetersPerSecond: null,
    capturedAt,
  };
}

describe("live location reducer", () => {
  it("starts explicitly and clears every sample on stop", () => {
    const started = liveLocationReducer(initialLiveLocationState, {
      type: "STARTED",
    });
    const received = liveLocationReducer(started, {
      type: "POSITION_RECEIVED",
      location: sample(85.324, 1),
      acceptedAt: 1,
    });
    expect(received.status).toBe("watching");
    expect(liveLocationReducer(received, { type: "STOPPED" })).toStrictEqual(
      initialLiveLocationState,
    );
  });

  it("keeps only the latest, previous, and three confidence samples", () => {
    const state = [0, 1, 2, 3].reduce(
      (current, index) =>
        liveLocationReducer(current, {
          type: "POSITION_RECEIVED",
          location: sample(85.324 + index * 0.001, index),
          acceptedAt: index,
        }),
      initialLiveLocationState,
    );
    expect(state.latest?.capturedAt).toBe(3);
    expect(state.previous?.capturedAt).toBe(2);
    expect(state.recentSamples.map((entry) => entry.acceptedAt)).toEqual([
      1, 2, 3,
    ]);
    expect(state.movement).toBe("moving");
  });

  it("does not call small GPS jitter movement", () => {
    const first = liveLocationReducer(initialLiveLocationState, {
      type: "POSITION_RECEIVED",
      location: sample(85.324, 1),
      acceptedAt: 1,
    });
    const second = liveLocationReducer(first, {
      type: "POSITION_RECEIVED",
      location: sample(85.324001, 2),
      acceptedAt: 2,
    });
    expect(second.movement).toBe("stationary");
  });
});
