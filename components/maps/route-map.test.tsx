// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { RouteMapWeb } from "./route-map.web";
import type { MapRouteOverlay } from "./map-types";

vi.mock("next/dynamic", () => ({
  default: () =>
    function MockDynamicMap(props: { label: string }) {
      return (
        <div role="region" aria-label={`${props.label} maplibre`}>
          maplibre route map
        </div>
      );
    },
}));

const routes: MapRouteOverlay[] = [
  {
    id: "route-one",
    name: "Origin to Destination",
    color: "#176B4D",
    points: [
      { id: "origin", label: "Origin", coordinates: [85.3, 27.7] },
      {
        id: "destination",
        label: "Destination",
        coordinates: [85.4, 27.6],
      },
    ],
  },
];

describe("free route map provider", () => {
  it("always renders the MapLibre map without a provider credential", () => {
    render(<RouteMapWeb routes={[...routes]} label="Test map" />);
    expect(
      screen.getByRole("region", { name: "Test map maplibre" }),
    ).toBeInTheDocument();
  });

  it("keeps points visible and explains when no road path exists", () => {
    render(<RouteMapWeb routes={[...routes]} label="Test map" />);
    expect(screen.getByText("Road guidance unavailable")).toBeVisible();
    expect(screen.getByText("maplibre route map")).toBeVisible();
  });

  it("renders accessible current-location accuracy and recenter controls", () => {
    render(
      <RouteMapWeb
        routes={[...routes]}
        label="Test map"
        currentLocation={{
          coordinates: [85.32, 27.68],
          accuracyMeters: 24,
          headingDegrees: null,
          capturedAt: 1,
          lowAccuracy: false,
          label: "You are here",
        }}
      />,
    );
    expect(screen.getByText("You are here")).toBeVisible();
    expect(screen.getByText(/Accuracy: approximately 24 m/)).toBeVisible();
    expect(
      screen.getByRole("button", {
        name: "Recenter map on your current location",
      }),
    ).toBeVisible();
  });
});
