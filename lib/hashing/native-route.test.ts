import { describe, expect, it } from "vitest";

import { nativeRoutePayloadSchema } from "@/features/native-routes/schema";
import {
  canonicalNativeRoutePayload,
  hashNativeRoutePayloadHex,
} from "@/lib/hashing/native-route";

const payload = nativeRoutePayloadSchema.parse({
  payloadVersion: 1,
  origin: {
    label: "Ratnapark",
    placeId: null,
    coordinates: [85.3153, 27.7068],
  },
  destination: {
    label: "Koteshwor",
    placeId: null,
    coordinates: [85.3497, 27.6786],
  },
  travelMode: "microbus",
  routePoints: [
    {
      id: "origin",
      label: "Ratnapark",
      coordinates: [85.3153, 27.7068],
    },
    {
      id: "destination",
      label: "Koteshwor",
      coordinates: [85.3497, 27.6786],
    },
  ],
  estimatedDurationMinutes: 38,
  estimatedCostNpr: 35,
  longJourney: false,
  bestTravelTime: "Before 8 AM",
  accessibilityInfo: null,
  trafficWarning: null,
  roadConditionWarning: null,
  localTip: "Ask for Koteshwor.",
  description: "A community-selected demo route.",
});

const payloadV2 = nativeRoutePayloadSchema.parse({
  ...payload,
  payloadVersion: 2,
  routePoints: payload.routePoints.map((point, index) => ({
    ...point,
    guidanceNote: index === 0 ? "Enter from the south service lane." : null,
  })),
});

describe("Native Route hashing", () => {
  it("uses a stable versioned payload and excludes local point IDs", async () => {
    expect(canonicalNativeRoutePayload(payload)).not.toContain('"id"');
    await expect(hashNativeRoutePayloadHex(payload)).resolves.toBe(
      "14401a28be55f38170e45ea7e2e5f70cdd57f9aaf0ad97d6b1009853e32876a3",
    );
  });

  it("produces the same hash for equivalent point coordinates", async () => {
    const equivalent = {
      ...payload,
      routePoints: payload.routePoints.map((point, index) => ({
        ...point,
        id: `different-${index}`,
        coordinates: [
          point.coordinates[0] + 0.00000001,
          point.coordinates[1] + 0.00000001,
        ] as [number, number],
      })),
    };
    await expect(hashNativeRoutePayloadHex(equivalent)).resolves.toBe(
      await hashNativeRoutePayloadHex(payload),
    );
  });

  it("commits the contributor's pass-through or stop designation", async () => {
    const changed = {
      ...payload,
      routePoints: payload.routePoints.map((point, index) =>
        index === 0 ? { ...point, behavior: "pass-through" as const } : point,
      ),
    };
    await expect(hashNativeRoutePayloadHex(changed)).resolves.not.toBe(
      await hashNativeRoutePayloadHex(payload),
    );
  });

  it("uses a deterministic version-2 vector that commits waypoint guidance", async () => {
    expect(canonicalNativeRoutePayload(payloadV2)).toContain(
      '"guidanceNote":"Enter from the south service lane."',
    );
    await expect(hashNativeRoutePayloadHex(payloadV2)).resolves.toBe(
      "9aee76572ea17dcd7f4a7118661ecca162b9ad95fc699327153a335681e2f5e4",
    );
    const changed = {
      ...payloadV2,
      routePoints: payloadV2.routePoints.map((point, index) =>
        index === 0
          ? { ...point, guidanceNote: "Use the north service lane." }
          : point,
      ),
    };
    await expect(hashNativeRoutePayloadHex(changed)).resolves.not.toBe(
      await hashNativeRoutePayloadHex(payloadV2),
    );
  });

  it("excludes transient road geometry and community comments from v2", async () => {
    const displayOnlyData = {
      ...payloadV2,
      roadGuidance: {
        provider: "osrm",
        path: [
          [85.3153, 27.7068],
          [85.3497, 27.6786],
        ],
      },
      comments: [{ body: "Helpful route." }],
    };
    await expect(hashNativeRoutePayloadHex(displayOnlyData)).resolves.toBe(
      await hashNativeRoutePayloadHex(payloadV2),
    );
  });
});
