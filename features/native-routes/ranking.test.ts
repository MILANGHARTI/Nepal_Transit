import { describe, expect, it } from "vitest";

import { nativeRouteToDiscoverable, type DiscoverableRoute } from "./model";
import { demoNativeRoutes } from "./fixtures";
import { rankDiscoverableRoutes } from "./ranking";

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
});
