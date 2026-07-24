import { afterEach, describe, expect, it, vi } from "vitest";

import { getGeolocationPermissionState } from "./geolocation-permission.web";
import {
  isGeolocationSupported,
  isSecureLocationContext,
  requestCurrentLocation,
  startLocationWatch,
} from "./geolocation-service.web";
import { LocationError } from "./location-errors";

function position(
  overrides: Partial<GeolocationCoordinates> = {},
): GeolocationPosition {
  return {
    coords: {
      longitude: 85.324,
      latitude: 27.681,
      accuracy: 24,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
      toJSON: () => ({}),
      ...overrides,
    },
    timestamp: 1_721_000_000_000,
    toJSON: () => ({}),
  };
}

function installGeolocation(
  implementation: Partial<Geolocation> = {},
): Geolocation {
  const geolocation: Geolocation = {
    getCurrentPosition: vi.fn(),
    watchPosition: vi.fn(() => 7),
    clearWatch: vi.fn(),
    ...implementation,
  };
  vi.stubGlobal("window", {});
  vi.stubGlobal("navigator", { geolocation });
  vi.stubGlobal("isSecureContext", true);
  return geolocation;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("browser geolocation service", () => {
  it("does not touch browser globals during import and reports unsupported", () => {
    vi.stubGlobal("navigator", undefined);
    expect(isGeolocationSupported()).toBe(false);
  });

  it("requests and validates one current position with private errors", async () => {
    const geolocation = installGeolocation({
      getCurrentPosition: vi.fn((success) => success(position())),
    });
    await expect(requestCurrentLocation()).resolves.toMatchObject({
      coordinates: [85.324, 27.681],
      accuracyMeters: 24,
      altitudeMeters: null,
    });
    expect(geolocation.getCurrentPosition).toHaveBeenCalledWith(
      expect.any(Function),
      expect.any(Function),
      {
        enableHighAccuracy: true,
        timeout: 12_000,
        maximumAge: 30_000,
      },
    );
  });

  it.each([
    [1, "permission-denied"],
    [2, "position-unavailable"],
    [3, "timeout"],
    [99, "unknown"],
  ] as const)("maps browser error %s to %s", async (code, expectedCode) => {
    installGeolocation({
      getCurrentPosition: vi.fn((_success, failure) =>
        failure?.({
          code,
          message: "27.681,85.324",
        } as GeolocationPositionError),
      ),
    });
    const error = await requestCurrentLocation().catch(
      (cause: unknown) => cause,
    );
    expect(error).toBeInstanceOf(LocationError);
    expect(error).toMatchObject({ code: expectedCode });
    expect((error as Error).message).not.toContain("27.681");
  });

  it("handles insecure and unsupported contexts", async () => {
    installGeolocation();
    vi.stubGlobal("isSecureContext", false);
    expect(isSecureLocationContext()).toBe(false);
    await expect(requestCurrentLocation()).rejects.toMatchObject({
      code: "insecure-context",
    });

    vi.stubGlobal("isSecureContext", true);
    vi.stubGlobal("navigator", {});
    await expect(requestCurrentLocation()).rejects.toMatchObject({
      code: "unsupported",
    });
  });

  it("returns an idempotent watch cleanup and ignores stale callbacks", () => {
    let success: PositionCallback | undefined;
    const geolocation = installGeolocation({
      watchPosition: vi.fn((callback) => {
        success = callback;
        return 42;
      }),
    });
    const onLocation = vi.fn();
    const cleanup = startLocationWatch(onLocation, vi.fn());

    success?.(position());
    expect(onLocation).toHaveBeenCalledTimes(1);
    cleanup();
    cleanup();
    success?.(position({ longitude: 85.4 }));

    expect(geolocation.clearWatch).toHaveBeenCalledWith(42);
    expect(geolocation.clearWatch).toHaveBeenCalledTimes(1);
    expect(onLocation).toHaveBeenCalledTimes(1);
  });
});

describe("geolocation permission query", () => {
  it.each(["granted", "prompt", "denied"] as const)(
    "returns %s when supported",
    async (state) => {
      vi.stubGlobal("navigator", {
        permissions: { query: vi.fn(async () => ({ state })) },
      });
      await expect(getGeolocationPermissionState()).resolves.toBe(state);
    },
  );

  it("fails safely when Permissions API is absent or rejects", async () => {
    vi.stubGlobal("navigator", {});
    await expect(getGeolocationPermissionState()).resolves.toBe("unavailable");

    vi.stubGlobal("navigator", {
      permissions: { query: vi.fn(async () => Promise.reject(new Error())) },
    });
    await expect(getGeolocationPermissionState()).resolves.toBe("unavailable");
  });
});
