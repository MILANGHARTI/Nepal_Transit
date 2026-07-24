// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { LocationOption } from "@/components/maps/location-selector.web";

import { NativeRouteBuilderWeb } from "./native-route-builder.web";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  submit: vi.fn(() => ({ ok: true as const })),
  requestCurrentLocation: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}));

vi.mock("@solana/wallet-adapter-react", () => ({
  useConnection: () => ({ connection: {} }),
  useWallet: () => ({
    connected: true,
    publicKey: {
      toBase58: () => "8Kd9sGqNwP2fMm4uVYc7Zx1Rb3Lt6AeHjQp5CnWs",
    },
  }),
}));

vi.mock("@/components/wallet/wallet-provider.web", () => ({
  useMgmWalletStatus: () => ({ networkStatus: "devnet" }),
}));

vi.mock("@/components/providers/native-route-demo-provider.web", () => ({
  useNativeRouteDemo: () => ({ submit: mocks.submit }),
}));

vi.mock("@/features/location/geolocation-service.web", () => ({
  requestCurrentLocation: mocks.requestCurrentLocation,
}));

vi.mock("@/components/maps/route-map", () => ({
  RouteMap: (props: {
    label: string;
    onAddPoint?: (point: [number, number]) => void;
    onMovePoint?: (pointId: string, point: [number, number]) => void;
  }) => (
    <div aria-label={props.label}>
      {props.onAddPoint ? (
        <>
          <button
            type="button"
            onClick={() => props.onAddPoint?.([85.32, 27.69])}
          >
            Add waypoint A
          </button>
          <button
            type="button"
            onClick={() => props.onAddPoint?.([85.33, 27.68])}
          >
            Add waypoint B
          </button>
          <button
            type="button"
            onClick={() => props.onMovePoint?.("native-origin", [85.31, 27.7])}
          >
            Move origin
          </button>
        </>
      ) : null}
    </div>
  ),
}));

vi.mock("@/lib/hashing/native-route", () => ({
  hashNativeRoutePayloadHex: vi.fn().mockResolvedValue("a".repeat(64)),
}));

const locations: LocationOption[] = [
  {
    id: "ratnapark",
    label: "Ratnapark",
    placeId: null,
    coordinates: [85.3153, 27.7068],
  },
  {
    id: "koteshwor",
    label: "Koteshwor",
    placeId: null,
    coordinates: [85.3497, 27.6786],
  },
];

async function reachRouteStep(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Continue" }));
  await user.click(screen.getByRole("button", { name: /Bus$/ }));
  await user.click(screen.getByRole("button", { name: "Continue" }));
  await user.click(
    screen.getByRole("button", { name: "Add origin and destination" }),
  );
}

describe("Native Route builder", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.NEXT_PUBLIC_MGM_PROGRAM_ID;
  });

  it("validates locations and travel mode before advancing", async () => {
    const user = userEvent.setup();
    const view = render(
      <NativeRouteBuilderWeb
        locationOptions={locations}
        initialOrigin=""
        initialDestination=""
      />,
    );
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Origin and destination are required",
    );

    view.unmount();
    render(
      <NativeRouteBuilderWeb
        locationOptions={locations}
        initialOrigin="Ratnapark"
        initialDestination="Koteshwor"
      />,
    );
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Choose a travel mode");
  });

  it("uses one-shot location as an editable origin with a privacy warning", async () => {
    const user = userEvent.setup();
    mocks.requestCurrentLocation.mockResolvedValue({
      coordinates: [85.321, 27.681],
      accuracyMeters: 18,
      altitudeMeters: null,
      altitudeAccuracyMeters: null,
      headingDegrees: null,
      speedMetersPerSecond: null,
      capturedAt: 1,
    });
    render(
      <NativeRouteBuilderWeb
        locationOptions={locations}
        initialOrigin=""
        initialDestination="Koteshwor"
      />,
    );
    await user.click(
      screen.getByRole("button", {
        name: "Use my current location as origin",
      }),
    );
    expect(mocks.requestCurrentLocation).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText("Origin")).toHaveValue("Current location");
    expect(screen.getByText(/Accuracy: approximately 18 m/)).toBeVisible();
    expect(screen.getByText(/Publishing this route may reveal/)).toBeVisible();

    await user.clear(screen.getByLabelText("Origin"));
    await user.type(screen.getByLabelText("Origin"), "Public bus stop");
    expect(screen.queryByText(/Publishing this route may reveal/)).toBeNull();
  });

  it("requires publication acknowledgment while the GPS origin is unchanged", async () => {
    const user = userEvent.setup();
    mocks.requestCurrentLocation.mockResolvedValue({
      coordinates: [85.321, 27.681],
      accuracyMeters: 18,
      altitudeMeters: null,
      altitudeAccuracyMeters: null,
      headingDegrees: null,
      speedMetersPerSecond: null,
      capturedAt: 1,
    });
    render(
      <NativeRouteBuilderWeb
        locationOptions={locations}
        initialOrigin=""
        initialDestination="Koteshwor"
      />,
    );
    await user.click(
      screen.getByRole("button", {
        name: "Use my current location as origin",
      }),
    );
    await reachRouteStep(user);
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.type(
      screen.getByLabelText("Estimated duration (minutes)"),
      "25",
    );
    await user.click(
      screen.getByRole("button", { name: "Review Native Route" }),
    );
    const publish = screen.getByRole("button", {
      name: "Add to local demonstration",
    });
    await user.click(screen.getByLabelText(/I reviewed the ordered points/));
    expect(publish).toBeDisabled();
    await user.click(
      screen.getByLabelText(
        /I understand that this origin point will become part of the public community route/,
      ),
    );
    expect(publish).toBeEnabled();
  });

  it("selects, labels, confirms, and cancels endpoints on the shared map", async () => {
    const user = userEvent.setup();
    render(
      <NativeRouteBuilderWeb
        locationOptions={locations}
        initialOrigin=""
        initialDestination=""
      />,
    );

    await user.click(
      screen.getByRole("button", { name: "Pick origin on map" }),
    );
    expect(screen.getByRole("status")).toHaveTextContent("Setting origin");
    await user.click(screen.getByRole("button", { name: "Add waypoint A" }));
    await user.type(screen.getByLabelText("Origin"), "Patan local gate");
    await user.click(screen.getByRole("button", { name: "Confirm origin" }));
    expect(
      screen.getByText(/Patan local gate · 27.690000/),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Pick destination on map" }),
    );
    await user.click(screen.getByRole("button", { name: "Add waypoint B" }));
    await user.type(screen.getByLabelText("Destination"), "Community college");
    await user.click(
      screen.getByRole("button", { name: "Cancel map selection" }),
    );
    expect(screen.getByText("Not selected")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Pick destination on map" }),
    );
    await user.click(screen.getByRole("button", { name: "Add waypoint B" }));
    await user.type(screen.getByLabelText("Destination"), "Community college");
    await user.click(
      screen.getByRole("button", { name: "Confirm destination" }),
    );
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(
      screen.getByRole("group", { name: "How is this route travelled?" }),
    ).toBeInTheDocument();
  });

  it("rejects identical endpoint coordinates", async () => {
    const user = userEvent.setup();
    render(
      <NativeRouteBuilderWeb
        locationOptions={locations}
        initialOrigin=""
        initialDestination=""
      />,
    );

    for (const [kind, label] of [
      ["origin", "Start"],
      ["destination", "Finish"],
    ] as const) {
      await user.click(
        screen.getByRole("button", {
          name: `Pick ${kind} on map`,
        }),
      );
      await user.click(screen.getByRole("button", { name: "Add waypoint A" }));
      await user.type(
        screen.getByLabelText(label === "Start" ? "Origin" : "Destination"),
        label,
      );
      await user.click(screen.getByRole("button", { name: `Confirm ${kind}` }));
    }

    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "cannot be the same map point",
    );
  });

  it("adds, reorders, removes, and undoes contributor waypoints", async () => {
    const user = userEvent.setup();
    render(
      <NativeRouteBuilderWeb
        locationOptions={locations}
        initialOrigin="Ratnapark"
        initialDestination="Koteshwor"
      />,
    );
    await reachRouteStep(user);
    await user.click(screen.getByRole("button", { name: "Add waypoint A" }));
    await user.click(screen.getByRole("button", { name: "Add waypoint B" }));
    const list = screen.getByRole("list", {
      name: "Ordered Native Route points",
    });
    expect(within(list).getAllByRole("listitem")).toHaveLength(4);
    await user.click(
      screen.getByRole("button", { name: "Move Waypoint 2 earlier" }),
    );
    expect(screen.getByLabelText("Point 2 label")).toHaveValue("Waypoint 2");
    await user.click(
      within(list).getAllByRole("button", { name: "Remove" })[0]!,
    );
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    await user.click(screen.getByRole("button", { name: "Undo last change" }));
    expect(within(list).getAllByRole("listitem")).toHaveLength(4);
  });

  it("keeps waypoint guidance as a text-only edit", async () => {
    const user = userEvent.setup();
    render(
      <NativeRouteBuilderWeb
        locationOptions={locations}
        initialOrigin="Ratnapark"
        initialDestination="Koteshwor"
      />,
    );
    await reachRouteStep(user);
    const undo = screen.getByRole("button", { name: "Undo last change" });
    expect(undo).toBeDisabled();
    await user.type(
      screen.getByLabelText("Point 1 waypoint guidance"),
      "Use the south entrance.",
    );
    expect(undo).toBeDisabled();
    expect(
      screen.getByRole("list", { name: "Ordered Native Route points" }),
    ).toHaveTextContent("Use the south entrance.");
  });

  it("enforces ten guidance points and supports point type, clear, and reset", async () => {
    const user = userEvent.setup();
    render(
      <NativeRouteBuilderWeb
        locationOptions={locations}
        initialOrigin="Ratnapark"
        initialDestination="Koteshwor"
      />,
    );
    await reachRouteStep(user);
    for (let index = 0; index < 11; index += 1) {
      await user.click(screen.getByRole("button", { name: "Add waypoint A" }));
    }
    const list = screen.getByRole("list", {
      name: "Ordered Native Route points",
    });
    expect(within(list).getAllByRole("listitem")).toHaveLength(12);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "up to 10 road guidance points",
    );
    await user.selectOptions(screen.getByLabelText("Point 2 type"), "stop");
    expect(screen.getByLabelText("Point 2 type")).toHaveValue("stop");
    await user.click(screen.getByRole("button", { name: "Clear route" }));
    expect(within(list).queryAllByRole("listitem")).toHaveLength(0);
    await user.click(
      screen.getByRole("button", { name: "Reset to endpoints" }),
    );
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
  });

  it("reaches review and publishes only after explicit confirmation", async () => {
    const user = userEvent.setup();
    render(
      <NativeRouteBuilderWeb
        locationOptions={locations}
        initialOrigin="Ratnapark"
        initialDestination="Koteshwor"
      />,
    );
    await reachRouteStep(user);
    await user.click(screen.getByRole("button", { name: "Move origin" }));
    await user.click(screen.getByRole("button", { name: "Undo last change" }));
    await user.clear(screen.getByLabelText("Point 1 label"));
    await user.type(screen.getByLabelText("Point 1 label"), "Ratnapark East");
    await user.type(
      screen.getByLabelText("Point 1 waypoint guidance"),
      "Enter from the south service lane.",
    );
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.type(
      screen.getByLabelText("Estimated duration (minutes)"),
      "38",
    );
    await user.click(
      screen.getByRole("button", { name: "Review Native Route" }),
    );
    expect(
      screen.getByLabelText("Native Route review map"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Ratnapark East → Koteshwor" }),
    ).toBeInTheDocument();
    const publish = screen.getByRole("button", {
      name: "Add to local demonstration",
    });
    expect(publish).toBeDisabled();
    await user.click(screen.getByLabelText(/I reviewed the ordered points/));
    await user.click(publish);
    expect(mocks.submit).toHaveBeenCalledOnce();
    expect(mocks.submit).toHaveBeenCalledWith(
      expect.objectContaining({
        origin: expect.objectContaining({
          label: "Ratnapark East",
          coordinates: [85.3153, 27.7068],
        }),
        routePoints: expect.arrayContaining([
          expect.objectContaining({
            label: "Ratnapark East",
            coordinates: [85.3153, 27.7068],
            guidanceNote: "Enter from the south service lane.",
          }),
        ]),
      }),
    );
    expect(mocks.push).toHaveBeenCalledWith(
      expect.stringMatching(/^\/native-routes\/.+\?created=demo$/),
    );
  });
});
