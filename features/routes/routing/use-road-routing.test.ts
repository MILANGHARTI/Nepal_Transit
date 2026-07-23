// @vitest-environment jsdom

import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { clearRoutingCacheForTests } from "./routing-cache";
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
  afterEach(() => {
    clearRoutingCacheForTests();
    vi.unstubAllGlobals();
  });

  it("uses a compatible stored path without a paid provider request", () => {
    const path = storedPath();
    const view = renderHook(() =>
      useRoadRouting({
        routeId: "test-route",
        points: basePoints,
        mode: "car",
        storedPath: path,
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

  it("loads a mocked dynamic road path for arbitrary points", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(
            JSON.stringify({ data: { ...storedPath(), provider: "osrm" } }),
          ),
        ),
    );
    const view = renderHook(() =>
      useRoadRouting({
        routeId: "test-route",
        points: basePoints,
        mode: "car",
        debounceMs: 0,
        dynamicRouting: true,
      }),
    );

    await waitFor(() =>
      expect(view.result.current).toMatchObject({
        status: "ready",
        path: { provider: "osrm" },
      }),
    );
  });

  it("keeps provider failures honest and line-free", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "Provider unavailable" }), {
          status: 503,
        }),
      ),
    );
    const view = renderHook(() =>
      useRoadRouting({
        routeId: "failed-route",
        points: basePoints,
        mode: "car",
        debounceMs: 0,
        dynamicRouting: true,
      }),
    );

    await waitFor(() => expect(view.result.current.status).toBe("unavailable"));
    expect(view.result.current.path).toBeNull();
    expect(view.result.current.message).toBe("Provider unavailable");
  });

  it("ignores a stale response after the contributor moves a point", async () => {
    let resolveFirst: ((response: Response) => void) | undefined;
    let resolveSecond: ((response: Response) => void) | undefined;
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<Response>((resolve) => {
            resolveFirst = resolve;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise<Response>((resolve) => {
            resolveSecond = resolve;
          }),
      );
    vi.stubGlobal("fetch", fetchMock);
    const movedPoints: RoutingWaypoint[] = [
      basePoints[0]!,
      {
        ...basePoints[1]!,
        coordinates: [85.25, 27.65],
      },
    ];
    const view = renderHook(
      ({ points }: { points: RoutingWaypoint[] }) =>
        useRoadRouting({
          routeId: "stale-route",
          points,
          mode: "car",
          debounceMs: 0,
          dynamicRouting: true,
        }),
      { initialProps: { points: basePoints } },
    );
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    view.rerender({ points: movedPoints });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

    resolveSecond?.(
      new Response(
        JSON.stringify({
          data: {
            ...storedPath(),
            provider: "osrm",
            distanceMeters: 2_000,
          },
        }),
      ),
    );
    await waitFor(() =>
      expect(view.result.current.path?.distanceMeters).toBe(2_000),
    );
    resolveFirst?.(
      new Response(
        JSON.stringify({
          data: {
            ...storedPath(),
            provider: "osrm",
            distanceMeters: 1_000,
          },
        }),
      ),
    );
    await new Promise((resolve) => window.setTimeout(resolve, 0));
    expect(view.result.current.path?.distanceMeters).toBe(2_000);
  });
});
