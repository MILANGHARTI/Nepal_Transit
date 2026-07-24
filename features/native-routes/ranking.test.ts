import { describe, expect, it } from "vitest";

import { nativeRouteToDiscoverable, type DiscoverableRoute } from "./model";
import { demoNativeRoutes } from "./fixtures";
import { calculateMgmTrustScore, rankDiscoverableRoutes } from "./ranking";

const verified = nativeRouteToDiscoverable(demoNativeRoutes[0]!);
const popularPending: DiscoverableRoute = {
  ...nativeRouteToDiscoverable(demoNativeRoutes[1]!),
  likeCount: 5_000,
  commentCount: 800,
};

describe("MGM route trust ranking", () => {
  it("keeps a verified route above a popular pending suggestion", () => {
    const result = rankDiscoverableRoutes(
      [popularPending, verified],
      {
        origin: "",
        destination: "",
        travelMode: "all",
        sort: "most-liked",
      },
      new Date("2026-07-20T00:00:00.000Z"),
    );
    expect(result[0]?.route.id).toBe(verified.id);
  });

  it("rewards a recent independent confirmation", () => {
    const stale = {
      ...verified,
      id: "stale",
      lastConfirmedAt: "2025-01-01T00:00:00.000Z",
    };
    const recent = {
      ...verified,
      id: "recent",
      lastConfirmedAt: "2026-07-19T00:00:00.000Z",
    };
    const result = rankDiscoverableRoutes(
      [stale, recent],
      {
        origin: "",
        destination: "",
        travelMode: "all",
        sort: "most-trusted",
      },
      new Date("2026-07-20T00:00:00.000Z"),
    );
    expect(result[0]?.route.id).toBe("recent");
  });

  it("reduces ranking when challenges increase", () => {
    const challenged = { ...verified, id: "challenged", challenges: 12 };
    const supported = { ...verified, id: "supported", challenges: 0 };
    const result = rankDiscoverableRoutes(
      [challenged, supported],
      {
        origin: "",
        destination: "",
        travelMode: "all",
        sort: "most-confirmed",
      },
      new Date("2026-07-20T00:00:00.000Z"),
    );
    expect(result[0]?.route.id).toBe("supported");
    expect(
      calculateMgmTrustScore(challenged, new Date("2026-07-20T00:00:00.000Z")),
    ).toBeLessThan(
      calculateMgmTrustScore(supported, new Date("2026-07-20T00:00:00.000Z")),
    );
  });

  it("applies travel-mode filtering and selected sorting", () => {
    const result = rankDiscoverableRoutes(
      [verified, popularPending],
      {
        origin: "Kirtipur",
        destination: "Kalimati",
        travelMode: "bicycle",
        sort: "fastest",
      },
      new Date("2026-07-20T00:00:00.000Z"),
    );
    expect(result.map((entry) => entry.route.id)).toEqual([popularPending.id]);
  });

  it("keeps exact endpoint matching ahead of broader corridor matches", () => {
    const exact = {
      ...popularPending,
      id: "exact-pending",
      origin: "Gaushala",
      destination: "New Baneshwor",
      points: verified.points,
    };
    const result = rankDiscoverableRoutes(
      [verified, exact],
      {
        origin: "Gaushala",
        destination: "New Baneshwor",
        travelMode: "all",
        sort: "most-trusted",
      },
      new Date("2026-07-20T00:00:00.000Z"),
    );
    expect(result[0]?.route.id).toBe("exact-pending");
  });

  it("adds route-start distance without allowing proximity to override trust", () => {
    const nearbyPending = {
      ...popularPending,
      id: "nearby-pending",
      points: [
        {
          ...popularPending.points[0]!,
          coordinates: [85.31, 27.68] as [number, number],
        },
        ...popularPending.points.slice(1),
      ],
    };
    const fartherVerified = {
      ...verified,
      id: "farther-verified",
      points: [
        {
          ...verified.points[0]!,
          coordinates: [85.34, 27.7] as [number, number],
        },
        ...verified.points.slice(1),
      ],
    };
    const result = rankDiscoverableRoutes(
      [nearbyPending, fartherVerified],
      {
        origin: "",
        destination: "",
        originCoordinates: [85.31, 27.68],
        travelMode: "all",
        sort: "most-trusted",
      },
      new Date("2026-07-20T00:00:00.000Z"),
    );
    expect(result[0]?.route.id).toBe("farther-verified");
    expect(
      result.find((entry) => entry.route.id === "nearby-pending"),
    ).toMatchObject({
      nearbyStart: true,
    });
    expect(
      result.find((entry) => entry.route.id === "nearby-pending")
        ?.distanceToStartMeters,
    ).toBeLessThan(1);
  });
});
