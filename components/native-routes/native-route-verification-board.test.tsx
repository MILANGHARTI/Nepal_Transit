// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { demoNativeRoutes } from "@/features/native-routes/fixtures";

import { NativeRouteVerificationBoardWeb } from "./native-route-verification-board.web";

const mocks = vi.hoisted(() => ({
  connected: false,
  wallet: "IndependentVerifierWallet1111111111111111111",
  verify: vi.fn(() => ({ ok: true as boolean, message: "" })),
  finalize: vi.fn(() => ({ ok: true as boolean, message: "" })),
}));

vi.mock("@solana/wallet-adapter-react", () => ({
  useConnection: () => ({ connection: {} }),
  useWallet: () => ({
    connected: mocks.connected,
    publicKey: mocks.connected ? { toBase58: () => mocks.wallet } : null,
  }),
}));

vi.mock("@/components/wallet/wallet-provider.web", () => ({
  useMgmWalletStatus: () => ({ networkStatus: "devnet" }),
}));

vi.mock("@/components/providers/native-route-demo-provider.web", () => ({
  useNativeRouteDemo: () => ({
    routes: [],
    verify: mocks.verify,
    finalize: mocks.finalize,
  }),
}));

vi.mock("@/components/maps/route-map", () => ({
  RouteMap: () => <div aria-label="Proposed route map" />,
}));

describe("Native Route verification board", () => {
  const pending = demoNativeRoutes.find((route) => route.status === "pending")!;

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.connected = false;
    mocks.wallet = "IndependentVerifierWallet1111111111111111111";
    delete process.env.NEXT_PUBLIC_MGM_PROGRAM_ID;
  });

  it("shows the disconnected state without recording a vote", async () => {
    const user = userEvent.setup();
    render(<NativeRouteVerificationBoardWeb indexedRoutes={[pending]} />);
    expect(screen.getByText("Verification history")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Confirm" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Connect a compatible");
    expect(mocks.verify).not.toHaveBeenCalled();
  });

  it("blocks the submitter and records an independent local vote", async () => {
    mocks.connected = true;
    mocks.wallet = pending.submitterWallet;
    const view = render(
      <NativeRouteVerificationBoardWeb indexedRoutes={[pending]} />,
    );
    expect(screen.getByRole("button", { name: "Confirm" })).toBeDisabled();
    expect(
      screen.getByText(/submitted the route and cannot vote/),
    ).toBeVisible();

    view.unmount();
    mocks.wallet = "IndependentVerifierWallet1111111111111111111";
    render(<NativeRouteVerificationBoardWeb indexedRoutes={[pending]} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Challenge" }));
    expect(mocks.verify).toHaveBeenCalledWith(
      pending.id,
      mocks.wallet,
      "challenge",
    );
  });

  it("enables finalization only at the three-voter threshold", async () => {
    mocks.connected = true;
    const eligible = {
      ...pending,
      confirmationCount: 3,
      challengeCount: 0,
    };
    const user = userEvent.setup();
    render(<NativeRouteVerificationBoardWeb indexedRoutes={[eligible]} />);
    await user.click(
      screen.getByRole("button", { name: "Finalize by protocol rules" }),
    );
    expect(mocks.finalize).toHaveBeenCalledWith(eligible.id);
  });

  it("shows readable v1 and v2 payload context before voting", () => {
    const versionTwo = {
      ...pending,
      id: "15200000-0000-4000-8000-000000000099",
      slug: "version-two-verification-preview",
      payloadVersion: 2 as const,
      routePoints: pending.routePoints.map((point, index) => ({
        ...point,
        guidanceNote: index === 1 ? "Take the left service road here." : null,
      })),
    };
    render(
      <NativeRouteVerificationBoardWeb indexedRoutes={[pending, versionTwo]} />,
    );

    expect(screen.getByText("Version 1")).toBeInTheDocument();
    expect(screen.getByText("Version 2")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Contributor guidance: Take the left service road here.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(/Verification remains route-level/),
    ).toHaveLength(2);
  });
});
