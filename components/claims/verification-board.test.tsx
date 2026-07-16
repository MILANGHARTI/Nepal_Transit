// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { IndexedClaim } from "@/features/claims/model";

import { VerificationBoardWeb } from "./verification-board.web";

const mocks = vi.hoisted(() => ({
  connected: false,
  verify: vi.fn(() => ({ ok: true as boolean, message: "" })),
  finalize: vi.fn(() => ({ ok: true as const })),
}));

vi.mock("@solana/wallet-adapter-react", () => ({
  useConnection: () => ({ connection: {} }),
  useWallet: () => ({
    connected: mocks.connected,
    publicKey: mocks.connected
      ? { toBase58: () => "IndependentVoterWallet" }
      : null,
  }),
}));

vi.mock("@/components/providers/demo-protocol-provider.web", () => ({
  useDemoProtocol: () => ({
    claims: [],
    profiles: [],
    verify: mocks.verify,
    finalize: mocks.finalize,
  }),
}));

const claim: IndexedClaim = {
  id: "pending-demo",
  chainAddress: null,
  routeId: "ratnapark-koteshwor",
  routeName: "Ratnapark to Koteshwor",
  claimType: "fareChange",
  displayValue: "NPR 40",
  note: "Demonstration claim",
  submitterWallet: "DifferentSubmitterWallet",
  submitterReputation: 100,
  status: "pending",
  confirmationWeight: 0,
  challengeWeight: 0,
  verificationCount: 0,
  requiredVerifications: 3,
  transactionSignature: null,
  isDemo: true,
  createdAt: "2026-07-16T00:00:00.000Z",
  verifications: [],
};

describe("claim verification board", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.connected = false;
    delete process.env.NEXT_PUBLIC_MGM_PROGRAM_ID;
  });

  it("renders a pending claim and confirm/challenge controls", () => {
    render(
      <VerificationBoardWeb indexedClaims={[claim]} createdDemo={false} />,
    );
    expect(screen.getByText("Fare change")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirm" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Challenge" })).toBeEnabled();
  });

  it("shows the disconnected error state without mutating the claim", async () => {
    const user = userEvent.setup();
    render(
      <VerificationBoardWeb indexedClaims={[claim]} createdDemo={false} />,
    );
    await user.click(screen.getByRole("button", { name: "Confirm" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Connect a compatible");
    expect(mocks.verify).not.toHaveBeenCalled();
  });

  it("surfaces a safe local verification error", async () => {
    mocks.connected = true;
    mocks.verify.mockReturnValueOnce({
      ok: false,
      message: "This wallet has already verified the claim.",
    });
    const user = userEvent.setup();
    render(
      <VerificationBoardWeb indexedClaims={[claim]} createdDemo={false} />,
    );
    await user.click(screen.getByRole("button", { name: "Challenge" }));
    expect(screen.getByRole("alert")).toHaveTextContent("already verified");
  });

  it("renders the empty state", () => {
    render(<VerificationBoardWeb indexedClaims={[]} createdDemo={false} />);
    expect(screen.getByText("No pending claims.")).toBeInTheDocument();
  });
});
