import { describe, expect, it } from "vitest";

import {
  formatLocationDistance,
  hasMovedAtLeast,
  haversineDistanceMeters,
  routeStartProximity,
} from "./location-distance";
import {
  currentLocationSchema,
  locationCoordinateSchema,
  type LocationCoordinate,
} from "./location-schema";

describe("location domain validation", () => {
  it("uses longitude, latitude order and rejects invalid values", () => {
    expect(locationCoordinateSchema.parse([85.324, 27.681])).toEqual([
      85.324, 27.681,
    ]);
    expect(locationCoordinateSchema.safeParse([181, 27.681]).success).toBe(
      false,
    );
    expect(locationCoordinateSchema.safeParse([85.324, -91]).success).toBe(
      false,
    );
  });

  it("preserves nullable browser values and rejects invalid readings", () => {
    const valid = currentLocationSchema.parse({
      coordinates: [85.324, 27.681],
      accuracyMeters: 24,
      altitudeMeters: null,
      altitudeAccuracyMeters: null,
      headingDegrees: null,
      speedMetersPerSecond: null,
      capturedAt: 1_721_000_000_000,
    });
    expect(valid.altitudeMeters).toBeNull();
    expect(
      currentLocationSchema.safeParse({
        ...valid,
        accuracyMeters: Number.NaN,
      }).success,
    ).toBe(false);
  });
});

describe("location distance helpers", () => {
  const satdobato: LocationCoordinate = [85.3167, 27.6588];
  const gwarko: LocationCoordinate = [85.332, 27.666];

  it("calculates Haversine distance without a geospatial dependency", () => {
    const distance = haversineDistanceMeters(satdobato, gwarko);
    expect(distance).toBeGreaterThan(1_600);
    expect(distance).toBeLessThan(1_800);
  });

  it("formats metres and kilometres truthfully", () => {
    expect(formatLocationDistance(420.4)).toBe("420 m");
    expect(formatLocationDistance(1_420)).toBe("1.4 km");
    expect(formatLocationDistance(Number.NaN)).toBe("Distance unavailable");
  });

  it("reports proximity and meaningful movement", () => {
    expect(routeStartProximity(satdobato, gwarko, 2_000)).toMatchObject({
      nearby: true,
    });
    expect(hasMovedAtLeast(satdobato, gwarko, 1_000)).toBe(true);
    expect(hasMovedAtLeast(satdobato, satdobato, 1)).toBe(false);
  });
});
