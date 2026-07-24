// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LocationError } from "@/features/location/location-errors";
import type { DiscoverableRoute } from "@/features/native-routes/model";
import type { NativeRoute } from "@/features/native-routes/model";
import { demoNativeRoutes } from "@/features/native-routes/fixtures";

import { ExploreRoutesWeb } from "./explore-routes.web";

const providerMock = vi.hoisted(() => ({ routes: [] as NativeRoute[] }));
const locationServiceMock = vi.hoisted(() => ({
  requestCurrentLocation: vi.fn(),
  startLocationWatch: vi.fn(),
}));
const permissionMock = vi.hoisted(() => ({
  getGeolocationPermissionState: vi.fn(),
}));

vi.mock("@/components/providers/native-route-demo-provider.web", () => ({
  useNativeRouteDemo: () => providerMock,
}));

vi.mock("@/features/location/geolocation-service.web", () => ({
  requestCurrentLocation: locationServiceMock.requestCurrentLocation,
  startLocationWatch: locationServiceMock.startLocationWatch,
}));

vi.mock("@/features/location/geolocation-permission.web", () => ({
  getGeolocationPermissionState: permissionMock.getGeolocationPermissionState,
}));

vi.mock("@/components/maps/location-selector.web", () => ({
  LocationSelectorWeb: (props: {
    label: string;
    value: { label: string };
    options: Array<{
      label: string;
      placeId: null;
      coordinates: [number, number];
    }>;
    onChange(value: {
      label: string;
      placeId: null;
      coordinates: [number, number] | null;
    }): void;
  }) => (
    <label>
      {props.label}
      <input
        aria-label={props.label}
        value={props.value.label}
        onChange={(event) => {
          const match = props.options.find(
            (option) => option.label === event.target.value,
          );
          props.onChange(
            match ?? {
              label: event.target.value,
              placeId: null,
              coordinates: null,
            },
          );
        }}
      />
    </label>
  ),
}));

vi.mock("@/components/maps/route-map", () => ({
  RouteMap: (props: {
    routes: Array<{ id: string }>;
    selectedRouteId: string | null;
    onSelectRoute(routeId: string): void;
  }) => (
    <div aria-label="Mock route map" data-selected={props.selectedRouteId}>
      {props.routes.map((route) => (
        <button
          key={route.id}
          type="button"
          onClick={() => props.onSelectRoute(route.id)}
        >
          Map select {route.id}
        </button>
      ))}
    </div>
  ),
}));

const route = (
  id: string,
  origin: string,
  destination: string,
  mode: DiscoverableRoute["travelMode"],
  duration: number,
): DiscoverableRoute => ({
  id,
  href: `/routes/${id}`,
  kind: "native",
  origin,
  destination,
  description: `${origin} to ${destination}`,
  travelMode: mode,
  estimatedDurationMinutes: duration,
  estimatedCostNpr: duration,
  verificationStatus: "community-verified",
  confirmations: 4,
  challenges: 0,
  contributorReputation: 120,
  trustScore: id === "fast-bus" ? 90 : id === "slow-bus" ? 80 : 70,
  likeCount: 0,
  commentCount: 1,
  lastConfirmedAt: "2026-07-19T00:00:00.000Z",
  createdAt: "2026-07-18T00:00:00.000Z",
  color: "#176B4D",
  points: [
    { id: `${id}-origin`, label: origin, coordinates: [85.3, 27.7] },
    {
      id: `${id}-destination`,
      label: destination,
      coordinates: [85.4, 27.6],
    },
  ],
  isDemo: true,
});

const routes = [
  route("slow-bus", "Ratnapark", "Koteshwor", "bus", 45),
  route("fast-bus", "Ratnapark", "Koteshwor", "bus", 30),
  route("bicycle", "Kirtipur", "Kalimati", "bicycle", 35),
];

describe("Explore route interactions", () => {
  beforeEach(() => {
    providerMock.routes = [];
    locationServiceMock.requestCurrentLocation.mockReset();
    locationServiceMock.startLocationWatch.mockReset();
    permissionMock.getGeolocationPermissionState.mockReset();
    permissionMock.getGeolocationPermissionState.mockResolvedValue("prompt");
    const values = new Map<string, string>();
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        get length() {
          return values.size;
        },
        clear: () => values.clear(),
        getItem: (key: string) => values.get(key) ?? null,
        key: (index: number) => [...values.keys()][index] ?? null,
        removeItem: (key: string) => {
          values.delete(key);
        },
        setItem: (key: string, value: string) => {
          values.set(key, value);
        },
      } satisfies Storage,
    });
  });

  it("explains first use before requesting and makes location the origin", async () => {
    const user = userEvent.setup();
    locationServiceMock.requestCurrentLocation.mockResolvedValue({
      coordinates: [85.32, 27.68],
      accuracyMeters: 24,
      altitudeMeters: null,
      altitudeAccuracyMeters: null,
      headingDegrees: null,
      speedMetersPerSecond: null,
      capturedAt: 1,
    });
    render(
      <ExploreRoutesWeb
        routes={routes}
        initialOrigin=""
        initialDestination=""
        dataSource="test"
        notices={[]}
        useLocalNativeState={false}
      />,
    );
    expect(
      screen.getByText("Find routes from where you are"),
    ).toBeInTheDocument();
    expect(locationServiceMock.requestCurrentLocation).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Use my location" }));
    await waitFor(() =>
      expect(screen.getByLabelText("Origin")).toHaveValue("Current location"),
    );
    expect(screen.getByText(/Accuracy: approximately 24 m/)).toBeVisible();
    expect(screen.getAllByText(/Route starts .* from you/)).toHaveLength(3);
    expect(screen.getByText("Temporary path to route start")).toBeVisible();
    expect(
      screen.getByText(/Road guidance to this route start is unavailable/),
    ).toBeVisible();
    expect(
      screen.getByText(
        /current point may be sent to the configured routing provider/,
      ),
    ).toBeVisible();
    expect(window.localStorage.getItem("mgm.location.enabled.v1")).toBe("true");

    await user.click(
      screen.getByRole("button", { name: "Stop using my location" }),
    );
    expect(screen.getByLabelText("Origin")).toHaveValue("");
    expect(window.localStorage.getItem("mgm.location.enabled.v1")).toBe(
      "false",
    );
  });

  it("keeps manual browsing available when permission is denied", async () => {
    const user = userEvent.setup();
    locationServiceMock.requestCurrentLocation.mockRejectedValue(
      new LocationError(
        "permission-denied",
        "Location access is blocked. You can choose an origin manually or enable location in your browser settings.",
      ),
    );
    render(
      <ExploreRoutesWeb
        routes={routes}
        initialOrigin=""
        initialDestination=""
        dataSource="test"
        notices={[]}
        useLocalNativeState={false}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Use my location" }));
    expect(await screen.findByText(/Location access is blocked/)).toBeVisible();
    await user.type(screen.getByLabelText("Origin"), "Ratnapark");
    expect(screen.getByLabelText("Origin")).toHaveValue("Ratnapark");
  });

  it("auto-obtains one position only for a remembered granted user", async () => {
    window.localStorage.setItem("mgm.location.enabled.v1", "true");
    permissionMock.getGeolocationPermissionState.mockResolvedValue("granted");
    locationServiceMock.requestCurrentLocation.mockResolvedValue({
      coordinates: [85.32, 27.68],
      accuracyMeters: 30,
      altitudeMeters: null,
      altitudeAccuracyMeters: null,
      headingDegrees: null,
      speedMetersPerSecond: null,
      capturedAt: 1,
    });
    render(
      <ExploreRoutesWeb
        routes={routes}
        initialOrigin=""
        initialDestination=""
        dataSource="test"
        notices={[]}
        useLocalNativeState={false}
      />,
    );
    await waitFor(() =>
      expect(locationServiceMock.requestCurrentLocation).toHaveBeenCalledTimes(
        1,
      ),
    );
    expect(screen.getByLabelText("Origin")).toHaveValue("Current location");
  });

  it.each(["prompt", "denied", "unavailable"] as const)(
    "does not surprise-request for remembered %s permission",
    async (permission) => {
      window.localStorage.setItem("mgm.location.enabled.v1", "true");
      permissionMock.getGeolocationPermissionState.mockResolvedValue(
        permission,
      );
      render(
        <ExploreRoutesWeb
          routes={routes}
          initialOrigin=""
          initialDestination=""
          dataSource="test"
          notices={[]}
          useLocalNativeState={false}
        />,
      );
      await waitFor(() =>
        expect(
          permissionMock.getGeolocationPermissionState,
        ).toHaveBeenCalledTimes(1),
      );
      expect(locationServiceMock.requestCurrentLocation).not.toHaveBeenCalled();
      if (permission === "denied") {
        expect(screen.getByText(/Location access is blocked/)).toBeVisible();
        expect(
          screen.queryByRole("button", { name: "Use my location" }),
        ).toBeNull();
      } else {
        expect(
          screen.getByRole("button", { name: "Use my location" }),
        ).toBeVisible();
      }
    },
  );

  it("starts and stops foreground watching only from guidance actions", async () => {
    const user = userEvent.setup();
    const cleanup = vi.fn();
    locationServiceMock.startLocationWatch.mockReturnValue(cleanup);
    locationServiceMock.requestCurrentLocation.mockResolvedValue({
      coordinates: [85.32, 27.68],
      accuracyMeters: 24,
      altitudeMeters: null,
      altitudeAccuracyMeters: null,
      headingDegrees: null,
      speedMetersPerSecond: null,
      capturedAt: 1,
    });
    render(
      <ExploreRoutesWeb
        routes={routes}
        initialOrigin=""
        initialDestination=""
        dataSource="test"
        notices={[]}
        useLocalNativeState={false}
      />,
    );
    expect(locationServiceMock.startLocationWatch).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Use my location" }));
    await user.click(screen.getByRole("button", { name: "Start guidance" }));
    expect(locationServiceMock.startLocationWatch).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Go to route start.")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Stop guidance" }));
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it("shows all user-controlled choices after three confident off-route samples", async () => {
    const user = userEvent.setup();
    let onWatchLocation:
      | ((location: {
          coordinates: [number, number];
          accuracyMeters: number;
          altitudeMeters: null;
          altitudeAccuracyMeters: null;
          headingDegrees: null;
          speedMetersPerSecond: null;
          capturedAt: number;
        }) => void)
      | undefined;
    locationServiceMock.startLocationWatch.mockImplementation((success) => {
      onWatchLocation = success;
      return vi.fn();
    });
    locationServiceMock.requestCurrentLocation.mockResolvedValue({
      coordinates: [85.32, 27.68],
      accuracyMeters: 20,
      altitudeMeters: null,
      altitudeAccuracyMeters: null,
      headingDegrees: null,
      speedMetersPerSecond: null,
      capturedAt: 1,
    });
    render(
      <ExploreRoutesWeb
        routes={routes}
        initialOrigin=""
        initialDestination="Koteshwor"
        dataSource="test"
        notices={[]}
        useLocalNativeState={false}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Use my location" }));
    await user.click(screen.getByRole("button", { name: "Start guidance" }));
    await act(async () => {
      onWatchLocation?.({
        coordinates: [85.3, 27.7],
        accuracyMeters: 15,
        altitudeMeters: null,
        altitudeAccuracyMeters: null,
        headingDegrees: null,
        speedMetersPerSecond: null,
        capturedAt: 2,
      });
    });
    await waitFor(() =>
      expect(screen.getByText("Following community route.")).toBeVisible(),
    );
    for (const capturedAt of [3, 4, 5]) {
      await act(async () => {
        onWatchLocation?.({
          coordinates: [85.5, 27.9],
          accuracyMeters: 15,
          altitudeMeters: null,
          altitudeAccuracyMeters: null,
          headingDegrees: null,
          speedMetersPerSecond: null,
          capturedAt,
        });
      });
    }
    expect(
      await screen.findByText(
        "You appear to have left the selected community route.",
      ),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Rejoin this route" }),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Find another community route" }),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Continue without guidance" }),
    ).toBeVisible();
  });

  it("searches origin/destination and shows the honest no-results action", async () => {
    const user = userEvent.setup();
    render(
      <ExploreRoutesWeb
        routes={routes}
        initialOrigin=""
        initialDestination=""
        dataSource="test"
        notices={[]}
        useLocalNativeState={false}
      />,
    );
    expect(screen.getByText("3 routes found")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Origin"), "Ratnapark");
    await user.type(screen.getByLabelText("Destination"), "Koteshwor");
    expect(screen.getByText("2 routes found")).toBeInTheDocument();

    await user.clear(screen.getByLabelText("Destination"));
    await user.type(screen.getByLabelText("Destination"), "Bhaktapur");
    expect(
      screen.getByText(
        "No community route has been found between these places yet.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Add Native Route" }),
    ).toHaveAttribute("href", expect.stringContaining("origin=Ratnapark"));
  });

  it("filters, sorts, and synchronizes card and map selection", async () => {
    const user = userEvent.setup();
    render(
      <ExploreRoutesWeb
        routes={routes}
        initialOrigin=""
        initialDestination=""
        dataSource="test"
        notices={[]}
        useLocalNativeState={false}
      />,
    );
    const map = screen.getByLabelText("Mock route map");
    expect(map).toHaveAttribute("data-selected", "fast-bus");

    await user.click(
      screen.getAllByRole("button", { name: "Show on map" })[0]!,
    );
    expect(map).toHaveAttribute("data-selected", "slow-bus");
    await user.click(
      screen.getByRole("button", { name: "Map select bicycle" }),
    );
    expect(map).toHaveAttribute("data-selected", "bicycle");

    await user.click(screen.getByRole("button", { name: "Bicycle" }));
    expect(screen.getByText("1 route found")).toBeInTheDocument();
    expect(screen.getByText("Kirtipur")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "All" }));
    await user.selectOptions(screen.getByLabelText("Sort results"), "fastest");
    const cards = screen.getAllByRole("article");
    expect(cards[0]).toHaveTextContent("Ratnapark");
    expect(cards[0]).toHaveTextContent("~30 min");
  });

  it("includes tab-local Native Routes when fixture mode is active", () => {
    providerMock.routes = [demoNativeRoutes[0]!];
    render(
      <ExploreRoutesWeb
        routes={[]}
        initialOrigin=""
        initialDestination=""
        dataSource="test"
        notices={[]}
        useLocalNativeState
      />,
    );
    expect(screen.getByText("1 route found")).toBeInTheDocument();
    expect(screen.getByText("Boudha")).toBeInTheDocument();
  });

  it("shows a newly published local route as an unverified suggestion", () => {
    providerMock.routes = [
      {
        ...demoNativeRoutes[1]!,
        id: "15200000-0000-4000-8000-000000000099",
        slug: "new-local-guided-route",
        payloadVersion: 2,
        origin: {
          label: "Local gate",
          placeId: null,
          coordinates: [85.31, 27.68],
        },
        destination: {
          label: "Community college",
          placeId: null,
          coordinates: [85.34, 27.7],
        },
        routePoints: [
          {
            id: "local-origin",
            label: "Local gate",
            coordinates: [85.31, 27.68],
            behavior: "stop",
            guidanceNote: "Enter from the south lane.",
          },
          {
            id: "local-destination",
            label: "Community college",
            coordinates: [85.34, 27.7],
            behavior: "stop",
            guidanceNote: "The entrance is on the bridge-side road.",
          },
        ],
        status: "pending",
        confirmationCount: 0,
        challengeCount: 0,
        trustScore: 18,
        isDemo: true,
      },
    ];
    render(
      <ExploreRoutesWeb
        routes={[]}
        initialOrigin=""
        initialDestination=""
        dataSource="test"
        notices={[]}
        useLocalNativeState
      />,
    );

    expect(screen.getByText("Local gate")).toBeInTheDocument();
    expect(screen.getByText("Community suggestion")).toBeInTheDocument();
    expect(screen.getByText("0 · 0 challenged")).toBeInTheDocument();
    expect(screen.getByLabelText("Mock route map")).toHaveAttribute(
      "data-selected",
      "native:15200000-0000-4000-8000-000000000099",
    );
  });

  it("does not recommend rejected local Native Routes", () => {
    providerMock.routes = [{ ...demoNativeRoutes[0]!, status: "rejected" }];
    render(
      <ExploreRoutesWeb
        routes={[]}
        initialOrigin=""
        initialDestination=""
        dataSource="test"
        notices={[]}
        useLocalNativeState
      />,
    );
    expect(screen.getByText("0 routes found")).toBeInTheDocument();
    expect(
      screen.getByText(/MGM does not fabricate a route/),
    ).toBeInTheDocument();
  });
});
