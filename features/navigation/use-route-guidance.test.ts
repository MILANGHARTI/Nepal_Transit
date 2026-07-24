// @vitest-environment jsdom

import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { CurrentLocation } from "@/features/location/location-types";

import { useRouteGuidance } from "./use-route-guidance.web";

const liveMock = vi.hoisted(() => ({
  start: vi.fn(),
  stop: vi.fn(),
  state: {
    status: "idle",
    latest: null,
    previous: null,
    recentSamples: [],
    movement: "unknown",
    error: null,
  },
}));

vi.mock("@/features/location/use-live-location.web", () => ({
  useLiveLocation: () => ({
    ...liveMock.state,
    start: liveMock.start,
    stop: liveMock.stop,
  }),
}));

const initialLocation: CurrentLocation = {
  coordinates: [85.32, 27.68],
  accuracyMeters: 20,
  altitudeMeters: null,
  altitudeAccuracyMeters: null,
  headingDegrees: null,
  speedMetersPerSecond: null,
  capturedAt: 1,
};

describe("useRouteGuidance", () => {
  beforeEach(() => {
    liveMock.start.mockReset();
    liveMock.stop.mockReset();
  });

  it("does not watch on render and starts only from explicit action", () => {
    const { result } = renderHook(() =>
      useRouteGuidance({
        initialLocation,
        routeId: "route-a",
        points: [],
        routePath: [],
      }),
    );
    expect(liveMock.start).not.toHaveBeenCalled();
    act(() => result.current.start());
    expect(liveMock.start).toHaveBeenCalledTimes(1);
    expect(result.current.phase).toBe("travelling-to-route-start");
  });

  it("stops the foreground watcher and resets guidance", () => {
    const { result } = renderHook(() =>
      useRouteGuidance({
        initialLocation,
        routeId: "route-a",
        points: [],
        routePath: [],
      }),
    );
    act(() => result.current.start());
    act(() => result.current.stop());
    expect(liveMock.stop).toHaveBeenCalledTimes(1);
    expect(result.current.phase).toBe("idle");
  });
});
