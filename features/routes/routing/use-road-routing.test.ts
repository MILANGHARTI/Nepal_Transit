// @vitest-environment jsdom

import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { routeBounds } from "./route-normalization";
import type { RoutePath, RoutingWaypoint } from "./routing-types";
import { useRoadRouting } from "./use-road-routing.web";

const basePoints: RoutingWaypoint[] = [
  {
    id: "origin",
    label: "Origin",
    coordinates: [85.1, 27.5],
    placeId: null,
    behavior: "stop",
    kind: "origin",
  },
  {
    id: "destination",
    label: "Destination",
    coordinates: [85.2, 27.6],
    placeId: null,
    behavior: "stop",
    kind: "destination",
  },
];

function storedPath(): RoutePath {
  const path = [
    [85.1, 27.5],
    [85.15, 27.55],
    [85.2, 27.6],
  ] as [number, number][];
  return {
    routeId: "test-route",
    provider: "fixture-osrm",
    mode: "car",
    path,
    bounds: routeBounds(path),
    distanceMeters: 1_000,
    durationSeconds: 600,
    legs: [
      {
        id: "leg",
        startLabel: "Origin",
        endLabel: "Destination",
        distanceMeters: 1_000,
        durationSeconds: 600,
        steps: [],
      },
    ],
    warnings: [],
    attribution: {
      label: "OpenStreetMap contributors",
      url: "https://www.openstreetmap.org/copyright",
      license: "ODbL",
    },
    guidanceLabel: "Stored demonstration road guidance",
    fixtureVersion: "test-v1",
    demonstration: true,
  };
}

describe("free stored road routing", () => {
  it("uses a compatible stored path without a paid provider request", () => {
    const view = renderHook(() =>
      useRoadRouting({
        routeId: "test-route",
        points: basePoints,
        mode: "car",
        storedPath: storedPath(),
      }),
    );
    expect(view.result.current).toMatchObject({
      status: "ready",
      path: { provider: "fixture-osrm", distanceMeters: 1_000 },
    });
  });

  it("shows an explicit unavailable state instead of a straight line", () => {
    const view = renderHook(() =>
      useRoadRouting({
        routeId: "test-route",
        points: basePoints,
        mode: "walking",
      }),
    );
    expect(view.result.current).toMatchObject({
      status: "unavailable",
      path: null,
    });
    expect(view.result.current.message).toContain(
      "has not drawn a direct line",
    );
  });
});
