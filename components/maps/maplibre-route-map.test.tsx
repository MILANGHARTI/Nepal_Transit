import { describe, expect, it } from "vitest";

import {
  createMapLibreRouteStyle,
  FREE_MAP_STYLE_URL,
} from "./maplibre-route-map.web";
import type { MapRouteOverlay } from "./map-types";

const pointsOnly: MapRouteOverlay = {
  id: "points-only",
  name: "Points only",
  color: "#176B4D",
  points: [
    { id: "a", label: "A", coordinates: [85.3, 27.7] },
    { id: "b", label: "B", coordinates: [85.4, 27.6] },
  ],
};

describe("MapLibre route geometry", () => {
  it("uses the keyless OpenFreeMap vector basemap", () => {
    expect(FREE_MAP_STYLE_URL).toBe(
      "https://tiles.openfreemap.org/styles/liberty",
    );
  });

  it("never creates a navigation line from marker points", () => {
    const style = createMapLibreRouteStyle([pointsOnly], null);
    expect(style.sources).not.toHaveProperty("route-points-only");
    expect(style.layers.map((layer) => layer.id)).not.toContain(
      "route-points-only-line",
    );
  });

  it("draws only the separately validated stored road path", () => {
    const roadPath = [
      [85.3, 27.7],
      [85.33, 27.69],
      [85.4, 27.6],
    ] as [number, number][];
    const style = createMapLibreRouteStyle(
      [
        {
          ...pointsOnly,
          id: "stored-road",
          path: roadPath,
          pathSource: "fixture-osrm",
        },
      ],
      null,
    );
    const source = style.sources["route-stored-road"];
    expect(source).toMatchObject({
      type: "geojson",
      data: {
        geometry: { type: "LineString", coordinates: roadPath },
      },
    });
  });

  it("does not render transient Google route content on MapLibre", () => {
    const style = createMapLibreRouteStyle(
      [
        {
          ...pointsOnly,
          path: [
            [85.3, 27.7],
            [85.4, 27.6],
          ],
          pathSource: "google",
        },
      ],
      null,
    );
    expect(style.sources).not.toHaveProperty("route-points-only");
  });

  it("styles a temporary access leg distinctly from community routes", () => {
    const style = createMapLibreRouteStyle(
      [
        {
          ...pointsOnly,
          id: "access",
          points: [],
          path: [
            [85.3, 27.7],
            [85.31, 27.71],
          ],
          pathSource: "osrm",
          role: "access-leg",
        },
      ],
      "community",
    );
    expect(
      style.layers.find((layer) => layer.id === "route-access-line"),
    ).toMatchObject({
      paint: { "line-dasharray": [1.5, 1.5] },
    });
  });

  it("uses a different dashed style for temporary rejoin routing", () => {
    const style = createMapLibreRouteStyle(
      [
        {
          ...pointsOnly,
          id: "rejoin",
          points: [],
          path: [
            [85.3, 27.7],
            [85.31, 27.71],
          ],
          pathSource: "osrm",
          role: "rejoin-leg",
        },
      ],
      "community",
    );
    expect(
      style.layers.find((layer) => layer.id === "route-rejoin-line"),
    ).toMatchObject({
      paint: { "line-dasharray": [0.8, 1.4] },
    });
  });
});
