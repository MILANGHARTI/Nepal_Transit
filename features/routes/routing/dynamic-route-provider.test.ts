import { describe, expect, it, vi } from "vitest";

import { createOsrmRouteProvider } from "./dynamic-route-provider";
import type { RouteRequest } from "./routing-types";

const request: RouteRequest = {
  routeId: "community-route",
  origin: {
    id: "origin",
    label: "Patan",
    coordinates: [85.32, 27.68],
    placeId: null,
    behavior: "stop",
    kind: "origin",
  },
  intermediates: [
    {
      id: "preferred-turn",
      label: "Use the service road",
      coordinates: [85.33, 27.69],
      placeId: null,
      behavior: "pass-through",
      kind: "waypoint",
    },
  ],
  destination: {
    id: "destination",
    label: "Baneshwor",
    coordinates: [85.34, 27.7],
    placeId: null,
    behavior: "stop",
    kind: "destination",
  },
  mode: "car",
};

describe("OSRM-compatible dynamic route provider", () => {
  it("requests ordered contributor points and normalizes dense road geometry", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          code: "Ok",
          routes: [
            {
              distance: 3_200,
              duration: 720,
              geometry: {
                type: "LineString",
                coordinates: [
                  [85.32, 27.68],
                  [85.321, 27.682],
                  [85.326, 27.687],
                  [85.33, 27.69],
                  [85.336, 27.696],
                  [85.34, 27.7],
                ],
              },
              legs: [
                {
                  distance: 1_400,
                  duration: 300,
                  steps: [
                    {
                      distance: 1_400,
                      duration: 300,
                      name: "Service Road",
                      maneuver: { type: "turn", modifier: "left" },
                    },
                  ],
                },
                {
                  distance: 1_800,
                  duration: 420,
                  steps: [],
                },
              ],
            },
          ],
        }),
        { status: 200 },
      ),
    );
    const provider = createOsrmRouteProvider({
      baseUrl: "https://routing.example.test",
      fetchImpl,
    });

    const result = await provider.computeRoute(request);

    expect(fetchImpl).toHaveBeenCalledOnce();
    expect(String(fetchImpl.mock.calls[0]?.[0])).toContain(
      "/route/v1/driving/85.32,27.68;85.33,27.69;85.34,27.7",
    );
    expect(result).toMatchObject({
      provider: "osrm",
      distanceMeters: 3_200,
      demonstration: false,
    });
    expect(result?.legs[0]).toMatchObject({
      startLabel: "Patan",
      endLabel: "Use the service road",
    });
    expect(result?.path.length).toBeGreaterThan(3);
    expect(result?.legs[0]?.steps[0]?.instruction).toBe(
      "turn left onto Service Road",
    );
  });

  it("rejects non-HTTPS provider configuration", () => {
    expect(() =>
      createOsrmRouteProvider({ baseUrl: "http://routing.example.test" }),
    ).toThrow("HTTPS");
  });
});
