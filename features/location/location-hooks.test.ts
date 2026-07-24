// @vitest-environment jsdom

import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { CurrentLocation } from "./location-types";
import { useCurrentLocation } from "./use-current-location.web";
import { useLiveLocation } from "./use-live-location.web";

const service = vi.hoisted(() => ({
  requestCurrentLocation: vi.fn(),
  startLocationWatch: vi.fn(),
}));

vi.mock("./geolocation-service.web", () => service);

const currentLocation: CurrentLocation = {
  coordinates: [85.324, 27.681],
  accuracyMeters: 24,
  altitudeMeters: null,
  altitudeAccuracyMeters: null,
  headingDegrees: null,
  speedMetersPerSecond: null,
  capturedAt: 1_721_000_000_000,
};

beforeEach(() => {
  service.requestCurrentLocation.mockReset();
  service.startLocationWatch.mockReset();
});

describe("useCurrentLocation", () => {
  it("does not request on render and deduplicates simultaneous requests", async () => {
    let resolve: ((location: CurrentLocation) => void) | undefined;
    service.requestCurrentLocation.mockReturnValue(
      new Promise<CurrentLocation>((complete) => {
        resolve = complete;
      }),
    );
    const { result } = renderHook(() => useCurrentLocation());
    expect(service.requestCurrentLocation).not.toHaveBeenCalled();

    let first: Promise<CurrentLocation | null> | undefined;
    let second: Promise<CurrentLocation | null> | undefined;
    act(() => {
      first = result.current.request();
      second = result.current.request();
    });
    expect(first).toBe(second);
    expect(service.requestCurrentLocation).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolve?.(currentLocation);
      await first;
    });
    expect(result.current.status).toBe("ready");
    expect(result.current.location).toEqual(currentLocation);
  });

  it("clears an in-flight result from application memory", async () => {
    let resolve: ((location: CurrentLocation) => void) | undefined;
    service.requestCurrentLocation.mockReturnValue(
      new Promise<CurrentLocation>((complete) => {
        resolve = complete;
      }),
    );
    const { result } = renderHook(() => useCurrentLocation());
    act(() => {
      void result.current.request();
      result.current.clear();
    });
    resolve?.(currentLocation);
    await waitFor(() => expect(result.current.status).toBe("idle"));
    expect(result.current.location).toBeNull();
  });
});

describe("useLiveLocation", () => {
  it("starts only after action and stops the watcher", () => {
    const cleanup = vi.fn();
    service.startLocationWatch.mockReturnValue(cleanup);
    const { result } = renderHook(() => useLiveLocation());
    expect(service.startLocationWatch).not.toHaveBeenCalled();

    act(() => result.current.start());
    expect(service.startLocationWatch).toHaveBeenCalledTimes(1);
    act(() => result.current.start());
    expect(service.startLocationWatch).toHaveBeenCalledTimes(1);

    act(() => result.current.stop());
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(result.current.latest).toBeNull();
  });

  it("accepts updates and always cleans up on unmount", () => {
    const cleanup = vi.fn();
    let onLocation: ((location: CurrentLocation) => void) | undefined;
    service.startLocationWatch.mockImplementation((success) => {
      onLocation = success;
      return cleanup;
    });
    const { result, unmount } = renderHook(() => useLiveLocation());
    act(() => result.current.start());
    act(() => onLocation?.(currentLocation));
    expect(result.current.latest).toEqual(currentLocation);

    unmount();
    expect(cleanup).toHaveBeenCalledTimes(1);
  });
});
