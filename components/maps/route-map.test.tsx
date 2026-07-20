// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { RouteMapWeb } from "./route-map.web";
import type { MapRouteOverlay } from "./map-types";

const dynamicState = vi.hoisted(() => ({ calls: 0 }));

vi.mock("next/dynamic", () => ({
  default: () => {
    const provider = dynamicState.calls++ === 0 ? "maplibre" : "google";
    return function MockDynamicMap(props: {
      label: string;
      onProviderError?: (message: string) => void;
    }) {
      return (
        <div role="region" aria-label={`${props.label} ${provider}`}>
          <span>{provider} route map</span>
          {provider === "google" ? (
            <button
              type="button"
              onClick={() => props.onProviderError?.("Loader failed.")}
            >
              Simulate Google loader failure
            </button>
          ) : null}
        </div>
      );
    };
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

describe("route map provider fallback", () => {
  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_GOOGLE_MAPS_ENABLED;
    delete process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    delete process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("renders an explained MapLibre fallback when Google is disabled", () => {
    render(<RouteMapWeb routes={[...routes]} label="Test map" />);
    expect(screen.getByText("MapLibre fallback active")).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Test map maplibre" }),
    ).toBeInTheDocument();
  });

  it("renders an explained fallback when the key is missing", () => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_MAPS_ENABLED", "true");
    render(<RouteMapWeb routes={[...routes]} label="Test map" />);
    expect(
      screen.getByText("Google Maps configuration missing"),
    ).toBeInTheDocument();
    expect(screen.getByText("maplibre route map")).toBeInTheDocument();
  });

  it("switches to MapLibre after a Google loader failure", async () => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_MAPS_ENABLED", "true");
    vi.stubEnv(
      "NEXT_PUBLIC_GOOGLE_MAPS_API_KEY",
      "restricted-browser-key-for-tests",
    );
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID", "configured-map-id");
    const user = userEvent.setup();
    render(<RouteMapWeb routes={[...routes]} label="Test map" />);
    expect(screen.getByText("google route map")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", {
        name: "Simulate Google loader failure",
      }),
    );
    expect(await screen.findByText("Google Maps could not load")).toBeVisible();
    expect(screen.getByText("maplibre route map")).toBeInTheDocument();
  });
});
