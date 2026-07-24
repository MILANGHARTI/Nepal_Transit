// @vitest-environment jsdom

import { render, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { MapCurrentLocation, MapRouteOverlay } from "./map-types";

const mapLibreMock = vi.hoisted(() => ({
  mapConstructors: 0,
  markers: [] as Array<{
    element: HTMLElement;
    setLngLat: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  }>,
  easeTo: vi.fn(),
}));

vi.mock("maplibre-gl", () => {
  class Map {
    constructor() {
      mapLibreMock.mapConstructors += 1;
    }
    addControl() {}
    on() {}
    getSource() {
      return undefined;
    }
    addSource() {}
    getLayer() {
      return undefined;
    }
    addLayer() {}
    getCanvas() {
      return document.createElement("canvas");
    }
    setStyle() {}
    fitBounds() {}
    remove() {}
    getZoom() {
      return 13;
    }
    easeTo = mapLibreMock.easeTo;
  }

  class Marker {
    readonly record;
    constructor({ element }: { element: HTMLElement }) {
      this.record = {
        element,
        setLngLat: vi.fn(),
        remove: vi.fn(),
      };
      mapLibreMock.markers.push(this.record);
    }
    setLngLat(coordinates: [number, number]) {
      this.record.setLngLat(coordinates);
      return this;
    }
    setPopup() {
      return this;
    }
    addTo() {
      return this;
    }
    on() {
      return this;
    }
    getLngLat() {
      return { lng: 85.3, lat: 27.7 };
    }
    remove() {
      this.record.remove();
    }
  }

  class Popup {
    setText() {
      return this;
    }
  }

  class LngLatBounds {
    empty = true;
    extend() {
      this.empty = false;
      return this;
    }
    isEmpty() {
      return this.empty;
    }
  }

  return {
    default: {
      Map,
      Marker,
      Popup,
      LngLatBounds,
      NavigationControl: class {},
      AttributionControl: class {},
    },
  };
});

import { MapLibreRouteMapWeb } from "./maplibre-route-map.web";

const routes: MapRouteOverlay[] = [
  {
    id: "community",
    name: "Community route",
    color: "#176B4D",
    points: [
      {
        id: "start",
        label: "Start",
        coordinates: [85.3, 27.7],
        kind: "origin",
      },
    ],
    path: null,
    isCommunityRoute: true,
  },
];

function location(longitude: number): MapCurrentLocation {
  return {
    coordinates: [longitude, 27.68],
    accuracyMeters: 18,
    headingDegrees: null,
    capturedAt: longitude,
    lowAccuracy: false,
    label: "You are here",
  };
}

describe("MapLibre current-location updates", () => {
  it("moves a dedicated marker without reconstructing the map or route markers", async () => {
    mapLibreMock.mapConstructors = 0;
    mapLibreMock.markers.length = 0;
    const { rerender } = render(
      <MapLibreRouteMapWeb
        routes={routes}
        label="Location map"
        currentLocation={location(85.32)}
      />,
    );
    await waitFor(() => expect(mapLibreMock.markers).toHaveLength(2));
    const currentMarker = mapLibreMock.markers.find(
      (marker) => marker.element.getAttribute("aria-label") === "You are here",
    );
    expect(currentMarker).toBeDefined();

    rerender(
      <MapLibreRouteMapWeb
        routes={routes}
        label="Location map"
        currentLocation={location(85.33)}
      />,
    );

    expect(mapLibreMock.mapConstructors).toBe(1);
    expect(mapLibreMock.markers).toHaveLength(2);
    expect(currentMarker?.setLngLat).toHaveBeenLastCalledWith([85.33, 27.68]);
  });
});
