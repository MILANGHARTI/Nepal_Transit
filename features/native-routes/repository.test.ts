import { describe, expect, it } from "vitest";

import { nativeRoutePointFromRow } from "./repository";

const row = {
  id: "35200000-0000-4000-8000-000000000001",
  route_id: "15200000-0000-4000-8000-000000000001",
  point_key: "local-service-road",
  label: "Service road turn",
  longitude: 85.32,
  latitude: 27.68,
  waypoint_order: 1,
  waypoint_behavior: "pass-through",
  guidance_note: null,
};

describe("Native Route waypoint persistence", () => {
  it("loads legacy points with stable keys and null guidance", () => {
    expect(nativeRoutePointFromRow(row)).toEqual({
      id: "local-service-road",
      label: "Service road turn",
      coordinates: [85.32, 27.68],
      behavior: "pass-through",
      guidanceNote: null,
    });
  });

  it("round-trips version-2 contributor guidance", () => {
    expect(
      nativeRoutePointFromRow({
        ...row,
        guidance_note: "Take the left service road here.",
      }),
    ).toMatchObject({
      id: "local-service-road",
      guidanceNote: "Take the left service road here.",
    });
  });
});
