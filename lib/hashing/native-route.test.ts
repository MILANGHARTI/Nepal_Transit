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

describe("Native Route hashing", () => {
  it("uses a stable versioned payload and excludes local point IDs", async () => {
    expect(canonicalNativeRoutePayload(payload)).not.toContain('"id"');
    await expect(hashNativeRoutePayloadHex(payload)).resolves.toBe(
      "f6f1c652aa8814430e73d6b03abbdea0cfd1bead127dd24cdf66e664bf6ce070",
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
});
