import { describe, expect, it } from "vitest";

import { demoNativeRoutes } from "./fixtures";
import { MAX_NATIVE_ROUTE_WAYPOINTS, nativeRoutePayloadSchema } from "./schema";

const validInput = () => {
  const route = demoNativeRoutes[0]!;
  return {
    payloadVersion: route.payloadVersion,
    origin: route.origin,
    destination: route.destination,
    travelMode: route.travelMode,
    routePoints: route.routePoints,
    estimatedDurationMinutes: route.estimatedDurationMinutes,
    estimatedCostNpr: route.estimatedCostNpr,
    longJourney: route.longJourney,
    bestTravelTime: route.bestTravelTime,
    accessibilityInfo: route.accessibilityInfo,
    trafficWarning: route.trafficWarning,
    roadConditionWarning: route.roadConditionWarning,
    localTip: route.localTip,
    description: route.description,
  };
};

describe("Native Route validation", () => {
  it("accepts a normalized valid contribution", () => {
    expect(nativeRoutePayloadSchema.parse(validInput())).toMatchObject({
      travelMode: "microbus",
      estimatedCostNpr: 45,
    });
  });

  it("rejects missing and identical locations", () => {
    const missing = validInput();
    missing.origin = { ...missing.origin, label: "" };
    expect(nativeRoutePayloadSchema.safeParse(missing).success).toBe(false);

    const identical = validInput();
    identical.destination = { ...identical.destination, label: "Boudha" };
    expect(nativeRoutePayloadSchema.safeParse(identical).success).toBe(false);
  });

  it("rejects malformed coordinates and too many waypoints", () => {
    const malformed = validInput();
    malformed.routePoints = [
      ...malformed.routePoints.slice(0, 1),
      {
        id: "bad",
        label: "Bad",
        coordinates: [181, 91] as [number, number],
        behavior: "stop" as const,
        guidanceNote: null,
      },
    ];
    expect(nativeRoutePayloadSchema.safeParse(malformed).success).toBe(false);

    const tooMany = validInput();
    tooMany.routePoints = Array.from(
      { length: MAX_NATIVE_ROUTE_WAYPOINTS + 1 },
      (_, index) => ({
        id: `point-${index}`,
        label: `Point ${index}`,
        coordinates: [85 + index / 1_000, 27.6] as [number, number],
        behavior: "pass-through" as const,
        guidanceNote: null,
      }),
    );
    expect(nativeRoutePayloadSchema.safeParse(tooMany).success).toBe(false);
  });

  it("requires unique points whose endpoints match the selected locations", () => {
    const duplicateIds = validInput();
    duplicateIds.routePoints = duplicateIds.routePoints.map((point) => ({
      ...point,
      id: "duplicate",
    }));
    expect(nativeRoutePayloadSchema.safeParse(duplicateIds).success).toBe(
      false,
    );

    const mismatchedOrigin = validInput();
    mismatchedOrigin.routePoints = mismatchedOrigin.routePoints.map(
      (point, index) =>
        index === 0
          ? { ...point, coordinates: [85.3, 27.7] as [number, number] }
          : point,
    );
    expect(nativeRoutePayloadSchema.safeParse(mismatchedOrigin).success).toBe(
      false,
    );
  });

  it("rejects invalid duration, negative cost, and markup", () => {
    expect(
      nativeRoutePayloadSchema.safeParse({
        ...validInput(),
        estimatedDurationMinutes: 0,
      }).success,
    ).toBe(false);
    expect(
      nativeRoutePayloadSchema.safeParse({
        ...validInput(),
        estimatedCostNpr: -1,
      }).success,
    ).toBe(false);
    expect(
      nativeRoutePayloadSchema.safeParse({
        ...validInput(),
        description: "<script>alert(1)</script>",
      }).success,
    ).toBe(false);
  });

  it("requires a mode and an explicit long-journey acknowledgment", () => {
    expect(
      nativeRoutePayloadSchema.safeParse({
        ...validInput(),
        travelMode: undefined,
      }).success,
    ).toBe(false);
    expect(
      nativeRoutePayloadSchema.safeParse({
        ...validInput(),
        estimatedDurationMinutes: 181,
        longJourney: false,
      }).success,
    ).toBe(false);
    expect(
      nativeRoutePayloadSchema.safeParse({
        ...validInput(),
        estimatedDurationMinutes: 181,
        longJourney: true,
      }).success,
    ).toBe(true);
  });

  it("enforces text limits and normalizes optional whitespace", () => {
    expect(
      nativeRoutePayloadSchema.safeParse({
        ...validInput(),
        localTip: "x".repeat(301),
      }).success,
    ).toBe(false);
    expect(
      nativeRoutePayloadSchema.safeParse({
        ...validInput(),
        description: "x".repeat(501),
      }).success,
    ).toBe(false);
    expect(
      nativeRoutePayloadSchema.parse({
        ...validInput(),
        description: "   ",
      }).description,
    ).toBeNull();
  });

  it("normalizes safe waypoint guidance and rejects script content", () => {
    const withGuidance = validInput();
    withGuidance.payloadVersion = 2;
    withGuidance.routePoints = withGuidance.routePoints.map((point, index) => ({
      ...point,
      guidanceNote:
        index === 0 ? "  Enter   from the south service lane.  " : "   ",
    }));
    const parsed = nativeRoutePayloadSchema.parse(withGuidance);
    expect(parsed.routePoints[0]?.guidanceNote).toBe(
      "Enter from the south service lane.",
    );
    expect(parsed.routePoints[1]?.guidanceNote).toBeNull();

    const unsafe = validInput();
    unsafe.payloadVersion = 2;
    unsafe.routePoints = unsafe.routePoints.map((point, index) => ({
      ...point,
      guidanceNote:
        index === 0 ? "<script>alert('route')</script>" : point.guidanceNote,
    }));
    expect(nativeRoutePayloadSchema.safeParse(unsafe).success).toBe(false);
  });

  it("keeps waypoint guidance out of payload version 1", () => {
    const versionOne = validInput();
    versionOne.routePoints = versionOne.routePoints.map((point, index) => ({
      ...point,
      guidanceNote: index === 0 ? "Use the service lane." : null,
    }));
    expect(nativeRoutePayloadSchema.safeParse(versionOne).success).toBe(false);
  });
});
