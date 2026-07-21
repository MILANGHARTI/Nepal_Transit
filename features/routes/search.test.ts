import { createHash } from "node:crypto";

import { describe, expect, it } from "vitest";

import { demoRoutes } from "./fixtures";
import { filterRoutes, parseRouteSearch } from "./search";

describe("demo route fixtures", () => {
  it("contains exactly the three approved demonstration routes", () => {
    expect(demoRoutes.map((route) => route.name)).toEqual([
      "Ratnapark to Koteshwor",
      "Lagankhel to Ratnapark",
      "Satdobato to King's College Nepal",
    ]);
    expect(demoRoutes.every((route) => route.isDemo)).toBe(true);
  });

  it("keeps stops ordered and geometry off-chain", () => {
    for (const route of demoRoutes) {
      expect(route.stops.map((stop) => stop.order)).toEqual(
        route.stops.map((_, index) => index + 1),
      );
      expect(route.geometry.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("uses the canonical SHA-256 route ID as the PDA hash", () => {
    for (const route of demoRoutes) {
      expect(route.routeHash).toBe(
        createHash("sha256").update(route.id).digest("hex"),
      );
    }
  });
});

describe("route search", () => {
  it("matches an origin and destination without a wallet", () => {
    const result = filterRoutes(
      demoRoutes,
      parseRouteSearch({ origin: "Satdobato", destination: "King's College" }),
    );

    expect(result).toHaveLength(1);
    expect(result[0]?.id).toBe("satdobato-kings-college");
  });

  it("matches intermediate stops", () => {
    const result = filterRoutes(
      demoRoutes,
      parseRouteSearch({ origin: "Jawalakhel", destination: "Tripureshwor" }),
    );

    expect(result.map((route) => route.id)).toContain("lagankhel-ratnapark");
  });

  it("returns no routes for an unmatched search", () => {
    expect(
      filterRoutes(
        demoRoutes,
        parseRouteSearch({ origin: "Pokhara", destination: "Biratnagar" }),
      ),
    ).toHaveLength(0);
  });

  it("respects ordered origin and destination stops", () => {
    expect(
      filterRoutes(
        demoRoutes,
        parseRouteSearch({ origin: "Koteshwor", destination: "Ratnapark" }),
      ),
    ).toHaveLength(0);
  });
});
